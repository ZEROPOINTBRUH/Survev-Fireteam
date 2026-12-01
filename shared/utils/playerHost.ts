/** RFC 2606 / template hosts that must not be advertised to real players. */
export function isPlaceholderPlayerHost(hostname: string): boolean {
    const h = hostname.replace(/^\[|\]$/g, "").toLowerCase().trim();
    if (!h) return true;
    if (h === "example.com" || h.endsWith(".example.com")) return true;
    if (h === "your.domain" || h.endsWith(".your.domain")) return true;
    if (h === "fireteam.example.com" || h === "survev.example.com") return true;
    return false;
}

/** Docker default bridge networks (not routable from players' browsers). */
export function isDockerBridgeIpv4(ip: string): boolean {
    return /^172\.(17|18)\.\d{1,3}\.\d{1,3}$/.test(ip.trim());
}

export function isPrivateIpv4(host: string): boolean {
    const h = host.replace(/^\[|\]$/g, "").trim();
    return h.startsWith("10.")
        || h.startsWith("192.168.")
        || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
}

/** Strip scheme and path from a region `address` / `publicAddress` field. */
export function regionAddressHostname(address: string): string {
    const raw = address
        .replace(/^https?:\/\//i, "")
        .replace(/\/.*$/, "")
        .trim();
    const host = raw.split(":")[0] ?? "";
    return host.replace(/^\[|\]$/g, "");
}

/**
 * Region address from the API/config is not what the browser can use — use the page origin
 * (Docker bridge IPs, template hosts, private container IP vs public WAN IP, etc.).
 */
export function shouldAdvertiseViaPageOrigin(
    regionAddress: string,
    pageHostname: string,
): boolean {
    const regionHost = regionAddressHostname(regionAddress).toLowerCase();
    const page = pageHostname.replace(/^\[|\]$/g, "").toLowerCase();
    if (!regionHost) return true;
    if (regionHost === page) return false;
    if (isPlaceholderPlayerHost(regionHost)) return true;
    if (isDockerBridgeIpv4(regionHost)) return true;
    if (isPrivateIpv4(regionHost) && !isPrivateIpv4(page)) return true;
    return false;
}