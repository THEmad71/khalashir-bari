"""One-time, allowlisted development data cleanup. Run from backend directory."""
import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import text
from app.db.session import engine
from app.core.config import get_settings

ADMIN = '6e35f600-015b-44fa-9c79-9aeedbacde1e'
VOLUNTEERS = {'dc8535b0-8644-43b8-98e8-796b91f200fc', '6095c5ef-fedb-4d1f-8074-67b578c5d0ad'}
DONATIONS = {'b84e3398-a91e-488f-a7ad-72d7f35d3dba', '3489ca0d-0591-4662-9a7a-af2c7e4899ba', 'f8ca689a-10c5-4b9b-adbc-863337a22c19', '88f1a7cd-642f-4652-ad8e-31c91b62c0f8', '59390901-890a-40b5-a471-d5a9c6b48de0', '53442ad9-9a18-4bfa-8cdd-491486a055a1'}
LEDGER = {'696a9140-3fc6-4e71-bac7-dcc4bd148a56', '4602b67d-1d90-46d7-b3ad-eb04566a7220', 'da945fa9-d5f3-42a7-8dc5-f40a7a81aefa', 'cd01ac20-8c2a-4a57-9eb4-57773932a6c3'}
PROJECT = {'9519be69-5fe0-441e-93e7-8876f6309877'}
VOL_CODE = 'VOL-dc8535b0864443b898e8796b91f200fc'
COUNTS = {'users': 3, 'sessions': 18, 'donations': 6, 'donation_audit_logs': 12, 'financial_accounts': 18, 'ledger_transactions': 4, 'ledger_entries': 8, 'projects': 1, 'organization_settings': 1, 'alembic_version': 1}


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def count(conn, table):
    return conn.scalar(text(f'SELECT count(*) FROM public."{table}"'))


def ids(conn, table):
    return set(conn.execute(text(f'SELECT id::text FROM public."{table}"')).scalars())


def backup(conn):
    # Data-only snapshot, including credentials and audit records. Keep private.
    folder = Path.home() / 'khalashir-bari-private-backups'
    folder.mkdir(mode=0o700, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    path = folder / f'pre-cleanup-{stamp}.json'
    parts = []
    for table in sorted(COUNTS):
        raw = conn.scalar(text(f'SELECT COALESCE(json_agg(row_to_json(t)), \'[]\'::json)::text FROM public."{table}" AS t'))
        require(len(json.loads(raw)) == COUNTS[table], f'Backup count mismatch: {table}')
        parts.append(json.dumps(table) + ': ' + raw)
    content = ('{\n' + ',\n'.join(parts) + '\n}\n').encode('utf-8')
    with path.open('xb') as file:
        file.write(content)
        file.flush()
        os.fsync(file.fileno())
    require(path.read_bytes() == content, 'Backup read-back failed')
    print('Backup saved:', path)
    print('Backup SHA256:', hashlib.sha256(content).hexdigest())
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--remove-empty-volunteer-account', action='store_true')
    args = parser.parse_args()
    require(get_settings().app_env == 'development', 'Development environment required')
    with engine.begin() as conn:
        conn.execute(text("SET LOCAL lock_timeout = '5s'"))
        conn.execute(text("SET LOCAL statement_timeout = '30s'"))
        actual = set(conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname='public'")).scalars())
        require(actual == set(COUNTS), 'Unexpected public tables; inspect schema before cleanup')
        # Prevent concurrent writes while validating, backing up and deleting.
        tables = ', '.join(f'public."{t}"' for t in sorted(COUNTS))
        conn.execute(text(f'LOCK TABLE {tables} IN SHARE ROW EXCLUSIVE MODE'))
        require(conn.scalar(text('SELECT version_num FROM public.alembic_version')) == '7c1dfc639ad4', 'Unexpected migration revision')
        for table, expected in COUNTS.items():
            require(count(conn, table) == expected, f'Unexpected count in {table}; aborting')
        require(ids(conn, 'users') == VOLUNTEERS | {ADMIN}, 'User IDs changed')
        require(ids(conn, 'donations') == DONATIONS, 'Donation IDs changed')
        require(ids(conn, 'ledger_transactions') == LEDGER, 'Ledger IDs changed')
        require(ids(conn, 'projects') == PROJECT, 'Project IDs changed')
        users = conn.execute(text('SELECT id::text, username, role, is_active FROM public.users')).all()
        require(set(map(tuple, users)) == {(ADMIN, 'aaa', 'admin', True), ('dc8535b0-8644-43b8-98e8-796b91f200fc', 'amad', 'volunteer', False), ('6095c5ef-fedb-4d1f-8074-67b578c5d0ad', 'donar1', 'volunteer', True)}, 'User state changed')
        require(conn.scalar(text("SELECT count(*) FROM public.ledger_transactions WHERE transaction_type='donation' AND source_type='donation' AND status='posted'")) == 4, 'Unexpected ledger types')
        require(conn.scalar(text("SELECT count(*) FROM public.donations d JOIN public.ledger_transactions t ON t.id=d.ledger_transaction_id AND t.source_id=d.id WHERE d.verification_status='verified' AND NOT d.is_voided")) == 4, 'Donation linkage changed')
        require(conn.scalar(text("SELECT sum(amount) FROM public.donations WHERE verification_status='verified' AND NOT is_voided")) == 1410, 'Verified amount changed')
        owned = conn.execute(text('SELECT id::text, code, owner_id::text, account_type FROM public.financial_accounts WHERE owner_id IS NOT NULL')).all()
        require(len(owned) == 1 and tuple(owned[0][1:]) == (VOL_CODE, 'dc8535b0-8644-43b8-98e8-796b91f200fc', 'asset'), 'Unexpected owned financial accounts')
        account_id = owned[0][0]
        require(conn.scalar(text('SELECT count(*) FROM public.ledger_entries WHERE account_id=CAST(:id AS uuid)'), {'id': account_id}) == 0, 'Volunteer account has ledger history; refusing removal')
        print('PASS: Database matches inspected test-data baseline.')
        print('Plan: remove 6 donations, 12 audit logs, 4 ledger transactions, 8 entries, 2 volunteers, 1 project, 18 sessions.')
        print('The empty volunteer-owned account must also be removed to delete its owner; retain the other 17 accounts.')
        if not args.apply:
            print('DRY RUN ONLY: no records changed, no backup created.')
            return
        require(args.remove_empty_volunteer_account, 'Explicit approval flag required for empty volunteer-owned account removal')
        backup(conn)
        # Exact table sets and counts were validated under locks above.
        # Remove dependents before parents; preserve admin and settings.
        for table in ('sessions', 'donation_audit_logs', 'donations', 'ledger_entries', 'ledger_transactions', 'projects'):
            result = conn.execute(text(f'DELETE FROM public."{table}"'))
            require(result.rowcount == COUNTS[table], f'Delete count mismatch: {table}')
        result = conn.execute(text('DELETE FROM public.financial_accounts WHERE id=CAST(:id AS uuid)'), {'id': account_id})
        require(result.rowcount == 1, 'Volunteer account delete failed')
        for user_id in sorted(VOLUNTEERS):
            result = conn.execute(text('DELETE FROM public.users WHERE id=CAST(:id AS uuid) AND role=\'volunteer\''), {'id': user_id})
            require(result.rowcount == 1, 'Volunteer delete failed')
        expected = {t: 0 for t in COUNTS}
        expected.update(users=1, financial_accounts=17, organization_settings=1, alembic_version=1)
        for table, n in expected.items():
            require(count(conn, table) == n, f'Post-cleanup count mismatch: {table}')
        require(ids(conn, 'users') == {ADMIN}, 'Admin preservation check failed')
        print('PASS: Post-cleanup counts verified inside transaction.')
    if args.apply:
        print('COMMIT SUCCESSFUL. Test financial balances are now zero. Login again.')


if __name__ == '__main__':
    main()
