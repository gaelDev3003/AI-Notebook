import { URL } from "url";

// Private IP ranges to block
const PRIVATE_RANGES = [
  { start: "10.0.0.0", end: "10.255.255.255" }, // 10.0.0.0/8
  { start: "172.16.0.0", end: "172.31.255.255" }, // 172.16.0.0/12
  { start: "192.168.0.0", end: "192.168.255.255" }, // 192.168.0.0/16
  { start: "127.0.0.0", end: "127.255.255.255" }, // 127.0.0.0/8 (loopback)
  { start: "169.254.0.0", end: "169.254.255.255" }, // 169.254.0.0/16 (link-local)
  { start: "100.64.0.0", end: "100.127.255.255" }, // 100.64.0.0/10 (CGN)
];

// Meta IPs to block
const META_IPS = ["0.0.0.0", "255.255.255.255"];

function ipToNumber(ip: string): number {
  return (
    ip
      .split(".")
      .reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0
  );
}

function isPrivateIP(ip: string): boolean {
  // Check IPv4 private ranges
  if (ip.includes(".")) {
    const ipNum = ipToNumber(ip);
    return PRIVATE_RANGES.some((range) => {
      const startNum = ipToNumber(range.start);
      const endNum = ipToNumber(range.end);
      return ipNum >= startNum && ipNum <= endNum;
    });
  }

  // Check IPv6 private ranges
  if (ip.includes(":")) {
    return (
      ip.startsWith("::1") || // IPv6 loopback
      ip.startsWith("fe80:") || // IPv6 link-local
      ip.startsWith("fc00:") || // IPv6 unique local
      ip.startsWith("fd00:") || // IPv6 unique local
      ip === "::" || // IPv6 unspecified
      ip === "::1" // IPv6 loopback
    );
  }

  return false;
}

function isMetaIP(ip: string): boolean {
  return META_IPS.includes(ip);
}

export async function validateUrl(
  urlString: string
): Promise<{ valid: boolean; error?: string; normalizedUrl?: string }> {
  try {
    // Basic URL validation
    const url = new URL(urlString);

    // Only allow HTTP/HTTPS
    if (!["http:", "https:"].includes(url.protocol)) {
      return {
        valid: false,
        error: "Only HTTP and HTTPS protocols are allowed",
      };
    }

    // Normalize URL
    const normalizedUrl = normalizeUrl(urlString);

    // Resolve DNS to get IP
    const hostname = url.hostname;
    let ip: string;

    try {
      // Use Node.js dns module for DNS resolution
      const dns = require("dns");
      const { promisify } = require("util");
      const lookup = promisify(dns.lookup);

      const result = await lookup(hostname, { family: 4 });
      ip = result.address;
    } catch (dnsError) {
      return { valid: false, error: "Unable to resolve hostname" };
    }

    // Check for private/meta IPs
    if (isPrivateIP(ip)) {
      return { valid: false, error: "Private IP addresses are not allowed" };
    }

    if (isMetaIP(ip)) {
      return { valid: false, error: "Meta IP addresses are not allowed" };
    }

    return { valid: true, normalizedUrl };
  } catch (error) {
    return { valid: false, error: "Invalid URL format" };
  }
}

export function normalizeUrl(urlString: string): string {
  try {
    const url = new URL(urlString);

    // Convert to lowercase
    url.hostname = url.hostname.toLowerCase();

    // Remove default ports
    if (
      (url.protocol === "http:" && url.port === "80") ||
      (url.protocol === "https:" && url.port === "443")
    ) {
      url.port = "";
    }

    // Remove hash
    url.hash = "";

    // Normalize trailing slash for root paths
    if (url.pathname === "/" && url.search === "" && urlString.endsWith("/")) {
      url.pathname = "/";
    } else if (
      url.pathname === "/" &&
      url.search === "" &&
      !urlString.endsWith("/")
    ) {
      // Keep as is for root
    } else if (url.pathname.endsWith("/") && url.search === "") {
      url.pathname = url.pathname.slice(0, -1);
    }

    return url.toString();
  } catch {
    return urlString;
  }
}

export async function fetchWithSSRFGuard(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const timeout = 10000; // 10 seconds
  const maxRedirects = 3;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Request timeout");
    }
    throw error;
  }
}
