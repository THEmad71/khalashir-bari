"""Bounded, process-local login protection for a small single-worker deployment."""
from collections import deque
from threading import Lock, BoundedSemaphore
from time import monotonic

from fastapi import HTTPException

WINDOW = 60
GLOBAL_LIMIT = 60
USERNAME_LIMIT = 6
_lock = Lock()
_attempts = deque()
_by_username = {}
login_slots = BoundedSemaphore(2)


def reserve_login_attempt(username: str) -> None:
    now = monotonic()
    with _lock:
        while _attempts and _attempts[0] <= now - WINDOW:
            _attempts.popleft()
        for key, attempts in list(_by_username.items()):
            while attempts and attempts[0] <= now - WINDOW:
                attempts.popleft()
            if not attempts:
                del _by_username[key]
        attempts = _by_username.get(username)
        if len(_attempts) >= GLOBAL_LIMIT or (attempts is not None and len(attempts) >= USERNAME_LIMIT):
            raise HTTPException(status_code=429, detail="Too many login attempts. Try again shortly.", headers={"Retry-After": "60"})
        _attempts.append(now)
        _by_username.setdefault(username, deque()).append(now)
