"""Resolve one Image Finder hop to a public numeric destination before sending."""
import asyncio
from dataclasses import dataclass
import ipaddress
import re
import socket
from urllib.parse import urlsplit

import httpx


@dataclass(frozen=True)
class Destination:
    url: httpx.URL
    host_header: str
    tls_name: str


def public_address(value):
    address = ipaddress.ip_address(value)
    if (not address.is_global or address.is_multicast or address.is_reserved
            or address.is_loopback or address.is_link_local or address.is_unspecified):
        raise ValueError("Non-public address")
    if address.version == 6:
        # Restrict to ordinary global unicast. Do not route through mapped,
        # scoped, translation or transition addresses.
        if ("%" in value or address not in ipaddress.ip_network("2000::/3")
                or address.sixtofour is not None or address.teredo is not None):
            raise ValueError("Unsupported address")
    return address


def parse_target(value):
    if len(value) > 8192 or "\\" in value or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError("Invalid URL")
    raw = urlsplit(value)
    if (not raw.hostname or raw.username is not None or "%" in raw.netloc
            or raw.netloc.endswith(":") or raw.scheme not in ("https", "http")):
        raise ValueError("Invalid authority")
    port = 443 if raw.scheme == "https" else 80
    if raw.port not in (None, port):
        raise ValueError("Unsupported port")
    parsed = httpx.URL(value)
    host = parsed.raw_host.decode("ascii").rstrip(".")
    if not host or parsed.scheme != raw.scheme or parsed.userinfo or parsed.port not in (None, port):
        raise ValueError("Invalid destination")
    if ":" in host:
        public_address(host)
    elif len(host) > 253 or not all(
        re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
        for label in host.split(".")
    ):
        raise ValueError("Invalid hostname")
    return parsed, host, port


async def resolve_destination(value):
    try:
        parsed, host, port = parse_target(value)
        answers = await asyncio.wait_for(
            asyncio.to_thread(socket.getaddrinfo, host, port, 0, socket.SOCK_STREAM),
            timeout=5,
        )
        # Validate every result before choosing one. Prefer IPv4 on dual-stack
        # sites because some deployments have no outbound IPv6 connectivity.
        addresses = [public_address(answer[4][0]) for answer in answers]
        if not addresses:
            return None, "unreachable"
        address = min(addresses, key=lambda ip: ip.version)
        # Build a new authority from the checked IP only. The original host is
        # retained solely for virtual hosting, TLS SNI and certificate checks.
        target = httpx.URL(scheme="https" if port == 443 else "http",
                           host=str(address), raw_path=parsed.raw_path)
        return Destination(target, f"[{host}]" if ":" in host else host, host), None
    except asyncio.TimeoutError:
        return None, "timeout"
    except (ValueError, httpx.InvalidURL, OverflowError):
        return None, "blocked_url"
    except OSError:
        return None, "unreachable"
