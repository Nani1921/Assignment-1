import time
import requests
from functools import wraps
from typing import Callable, Optional, Any, Awaitable

class ApiMonClient:
    def __init__(self, api_key: str, service: str, base_url: str = "http://localhost:4000") -> None:
        self.api_key = api_key
        self.service = service
        self.base_url = base_url.rstrip('/')

    def send(self, *, endpoint: str, method: Optional[str], latency_ms: int, status_code: int, success: bool, error_message: Optional[str] = None, timestamp: Optional[int] = None) -> None:
        payload = {
            "apiKey": self.api_key,
            "service": self.service,
            "endpoint": endpoint,
            "method": method,
            "timestamp": int(timestamp or time.time() * 1000),
            "latencyMs": latency_ms,
            "statusCode": status_code,
            "success": success,
            "errorMessage": error_message,
        }
        try:
            requests.post(f"{self.base_url}/api/ingest", json=payload, timeout=2)
        except Exception:
            pass


def monitor(client: ApiMonClient, endpoint: str, method: Optional[str] = None) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            start = time.time()
            try:
                result = func(*args, **kwargs)
                latency_ms = int((time.time() - start) * 1000)
                client.send(endpoint=endpoint, method=method, latency_ms=latency_ms, status_code=200, success=True)
                return result
            except Exception as e:  # noqa: BLE001
                latency_ms = int((time.time() - start) * 1000)
                client.send(endpoint=endpoint, method=method, latency_ms=latency_ms, status_code=500, success=False, error_message=str(e))
                raise
        return wrapper
    return decorator


def monitor_async(client: ApiMonClient, endpoint: str, method: Optional[str] = None) -> Callable[[Callable[..., Awaitable[Any]]], Callable[..., Awaitable[Any]]]:
    def decorator(func: Callable[..., Awaitable[Any]]) -> Callable[..., Awaitable[Any]]:
        @wraps(func)
        async def wrapper(*args: Any, **kwargs: Any) -> Any:
            start = time.time()
            try:
                result = await func(*args, **kwargs)
                latency_ms = int((time.time() - start) * 1000)
                client.send(endpoint=endpoint, method=method, latency_ms=latency_ms, status_code=200, success=True)
                return result
            except Exception as e:  # noqa: BLE001
                latency_ms = int((time.time() - start) * 1000)
                client.send(endpoint=endpoint, method=method, latency_ms=latency_ms, status_code=500, success=False, error_message=str(e))
                raise
        return wrapper
    return decorator
