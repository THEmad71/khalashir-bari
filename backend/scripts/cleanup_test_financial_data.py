"""Allowlisted cleanup of dummy financial data in the Neon dev database."""
import argparse
import hashlib
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import text

from app.core.config import get_settings
from app.db.session import engine


EXPECTED_HOST = (
    "ep-dry-truth-bionv2ji-pooler.c-5.ap-southeast-1.aws.neon.tech"
)

DONATIONS = {
    "a74400e0-1cf3-4b49-8484-6ff5af498cbe",
    "56b1d105-6b1b-4c02-980f-01b0d8b93683",
    "c448b6e5-968d-46b7-b3db-797b2279cfbe",
    "327897f4-2be6-4ca3-ae09-101d1817da9a",
    "e230c130-593a-472c-bac8-a2b8c66b2d0f",
}

TRANSACTIONS = {
    "1ab9ad76-501f-48bd-bc47-d2b7d6fdc7d9",
    "a820f7b6-e23e-476a-a7bb-feb6b2604eab",
    "3c8075d9-5da7-4d87-9ad6-fca17a9f04e2",
    "13c81a7e-f44e-4cc8-9a6b-1eedc584be1e",
    "29093f55-778f-4279-bd62-d38bc21d9bf0",
    "7969232b-0b17-479f-a6b8-1b7bdd1bfb64",
    "f91d606f-4d07-45cf-bde5-bd4afa1e7123",
    "1f415bd9-2c99-442d-a666-70c4226589aa",
    "13ff15c5-8dcb-4ac7-99f0-b271fbd47521",
}

EXPECTED_TABLES = {
    "alembic_version",
    "donation_audit_logs",
    "donations",
    "financial_accounts",
    "ledger_entries",
    "ledger_transactions",
    "organization_settings",
    "projects",
    "sessions",
    "users",
}

PROTECTED = (
    "users",
    "sessions",
    "projects",
    "financial_accounts",
    "organization_settings",
    "alembic_version",
)

DELETED_TABLES = (
    "donation_audit_logs",
    "donations",
    "ledger_entries",
    "ledger_transactions",
)


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def table_count(conn, table):
    return conn.scalar(
        text(f'SELECT count(*) FROM public."{table}"')
    )


def snapshot(conn, table):
    return conn.scalar(
        text(
            f'SELECT COALESCE('
            f'json_agg(row_to_json(t) ORDER BY row_to_json(t)::text), '
            f"'[]'::json)::text "
            f'FROM public."{table}" t'
        )
    )


def create_backup(conn):
    folder = (
        Path.home() / "khalashir-bari-private-backups"
    )
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)

    stamp = datetime.now(timezone.utc).strftime(
        "%Y%m%dT%H%M%S%fZ"
    )

    path = folder / f"financial-cleanup-{stamp}.json"

    data = {
        table: json.loads(snapshot(conn, table))
        for table in DELETED_TABLES
    }

    content = json.dumps(
        data, ensure_ascii=False, indent=2
    ).encode("utf-8")

    with path.open("xb") as file:
        file.write(content)
        file.flush()
        os.fsync(file.fileno())

    require(
        path.read_bytes() == content,
        "Backup verification failed.",
    )

    digest = hashlib.sha256(content).hexdigest()

    print("\nBACKUP:", path)
    print("SHA256:", digest)

    return path


def validate(conn):
    actual_tables = set(
        conn.execute(
            text(
                "SELECT tablename FROM pg_tables "
                "WHERE schemaname='public'"
            )
        ).scalars()
    )

    require(
        actual_tables == EXPECTED_TABLES,
        "Database table structure changed.",
    )

    require(
        conn.scalar(text("SELECT current_database()")) == "neondb",
        "Wrong database.",
    )

    require(
        engine.url.host == EXPECTED_HOST,
        "Unexpected Neon host.",
    )

    require(
        get_settings().app_env == "development",
        "Development environment required.",
    )

    users = set(
        conn.execute(
            text("SELECT id::text FROM public.users")
        ).scalars()
    )

    expected_users = {
        "6e35f600-015b-44fa-9c79-9aeedbacde1e",
        "27cd4646-43d1-4931-b070-18773aa323f4",
        "a3ca3558-ebe6-4f81-b4c4-273166fd7cf6",
    }

    require(users == expected_users, "User baseline changed.")

    require(table_count(conn, "sessions") == 16,
            "Session count changed.")
    require(table_count(conn, "projects") == 2,
            "Project count changed.")
    require(table_count(conn, "financial_accounts") == 17,
            "Financial account count changed.")
    require(table_count(conn, "organization_settings") == 1,
            "Organization settings count changed.")

    donation_ids = set(
        conn.execute(
            text("SELECT id::text FROM public.donations")
        ).scalars()
    )

    transaction_ids = set(
        conn.execute(
            text("SELECT id::text FROM public.ledger_transactions")
        ).scalars()
    )

    require(donation_ids == DONATIONS,
            "Donation IDs changed.")
    require(transaction_ids == TRANSACTIONS,
            "Transaction IDs changed.")

    require(table_count(conn, "donation_audit_logs") == 10,
            "Audit log count changed.")
    require(table_count(conn, "ledger_entries") == 18,
            "Ledger entry count changed.")

    require(
        conn.scalar(text("""
            SELECT count(*)
            FROM public.ledger_transactions
            WHERE status = 'posted'
              AND (
                (transaction_type = 'donation'
                 AND source_type = 'donation')
                OR
                (transaction_type = 'expense'
                 AND source_type = 'expense')
              )
        """)) == 9,
        "Unexpected transaction types or statuses.",
    )

    # Every donation must reference its matching transaction.
    require(
        conn.scalar(text("""
            SELECT count(*)
            FROM public.donations d
            JOIN public.ledger_transactions t
              ON t.id = d.ledger_transaction_id
             AND t.source_id = d.id
            WHERE t.id::text = ANY(:ids)
        """), {"ids": list(TRANSACTIONS)}) == 5,
        "Donation-to-ledger mapping changed.",
    )

    # Every ledger entry must belong to one of the nine targets.
    require(
        conn.scalar(text("""
            SELECT count(*)
            FROM public.ledger_entries
            WHERE transaction_id::text = ANY(:ids)
        """), {"ids": list(TRANSACTIONS)}) == 18,
        "Ledger entry mapping changed.",
    )

    # Audit logs must be exactly two per target donation.
    audit_counts = conn.execute(text("""
        SELECT donation_id::text, count(*)
        FROM public.donation_audit_logs
        GROUP BY donation_id
    """)).all()

    require(
        {row[0] for row in audit_counts} == DONATIONS
        and all(row[1] == 2 for row in audit_counts),
        "Unexpected donation audit relationships.",
    )

    # No target may be referenced by an external reversal.
    external_reversals = conn.scalar(text("""
        SELECT count(*)
        FROM public.ledger_transactions
        WHERE reversal_of_id::text = ANY(:ids)
          AND id::text <> ALL(:ids)
    """), {"ids": list(TRANSACTIONS)})

    require(
        external_reversals == 0,
        "External reversal references exist.",
    )

    # No internal reversal links in this cleanup batch.
    internal_reversals = conn.scalar(text("""
        SELECT count(*)
        FROM public.ledger_transactions
        WHERE id::text = ANY(:ids)
          AND reversal_of_id IS NOT NULL
    """), {"ids": list(TRANSACTIONS)})

    require(
        internal_reversals == 0,
        "Target transactions contain reversal references.",
    )

    return {
        table: snapshot(conn, table)
        for table in PROTECTED
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    parser.add_argument(
        "--confirm-test-financial-cleanup",
        action="store_true",
    )

    args = parser.parse_args()

    if args.apply:
        require(
            args.confirm_test_financial_cleanup,
            "Explicit confirmation required.",
        )

    all_tables = sorted(EXPECTED_TABLES)

    with engine.begin() as conn:
        conn.execute(text("SET LOCAL lock_timeout = '5s'"))
        conn.execute(text("SET LOCAL statement_timeout = '30s'"))

        lock_list = ", ".join(
            f'public."{table}"' for table in all_tables
        )

        conn.execute(
            text(
                f"LOCK TABLE {lock_list} "
                "IN SHARE ROW EXCLUSIVE MODE"
            )
        )

        protected_before = validate(conn)

        print("\n=== CLEANUP PLAN ===")
        for table in DELETED_TABLES:
            print(f"{table}: {table_count(conn, table)}")

        if not args.apply:
            print("\nDRY RUN ONLY. No records changed.")
            return

        backup_path = create_backup(conn)

        # FK-safe deletion order.
        for donation_id in sorted(DONATIONS):
            result = conn.execute(
                text("""
                    DELETE FROM public.donation_audit_logs
                    WHERE donation_id = CAST(:id AS uuid)
                """),
                {"id": donation_id},
            )
            require(result.rowcount == 2,
                    "Unexpected audit deletion count.")

        for donation_id in sorted(DONATIONS):
            result = conn.execute(
                text("""
                    DELETE FROM public.donations
                    WHERE id = CAST(:id AS uuid)
                """),
                {"id": donation_id},
            )
            require(result.rowcount == 1,
                    "Donation deletion failed.")

        for transaction_id in sorted(TRANSACTIONS):
            result = conn.execute(
                text("""
                    DELETE FROM public.ledger_entries
                    WHERE transaction_id = CAST(:id AS uuid)
                """),
                {"id": transaction_id},
            )
            require(result.rowcount == 2,
                    "Ledger entry deletion failed.")

        for transaction_id in sorted(TRANSACTIONS):
            result = conn.execute(
                text("""
                    DELETE FROM public.ledger_transactions
                    WHERE id = CAST(:id AS uuid)
                """),
                {"id": transaction_id},
            )
            require(result.rowcount == 1,
                    "Transaction deletion failed.")

        for table in DELETED_TABLES:
            require(
                table_count(conn, table) == 0,
                f"Cleanup verification failed: {table}",
            )

        for table, before in protected_before.items():
            require(
                snapshot(conn, table) == before,
                f"Protected table changed: {table}",
            )

        print("\nPASS: All deletion checks passed.")
        print("PASS: All protected tables unchanged.")
        print("BACKUP:", backup_path)

    print("\nCLEANUP COMMITTED SUCCESSFULLY.")


if __name__ == "__main__":
    main()

