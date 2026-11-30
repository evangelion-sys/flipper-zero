/**
 * Pure IPv4 and CIDR subnet calculation utilities.
 */

export function parseIpv4(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet < 0 || octet > 255) return null;
    num = (num << 8) | octet;
  }
  return num >>> 0;
}

export function formatIpv4(num: number): string {
  const u = num >>> 0;
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.');
}

export function isValidIpv4(ip: string): boolean {
  return parseIpv4(ip) !== null;
}

export function prefixToMaskInt(prefixLength: number): number {
  if (prefixLength <= 0) return 0;
  if (prefixLength >= 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - prefixLength)) >>> 0;
}

export function prefixToMaskString(prefixLength: number): string {
  return formatIpv4(prefixToMaskInt(prefixLength));
}

export interface SubnetInfo {
  ip: string;
  prefixLength: number;
  netmask: string;
  networkAddress: string;
  broadcastAddress: string;
  firstUsableHost: string;
  lastUsableHost: string;
  usableHostCount: number;
  cidr: string;
}

export function computeSubnetInfo(ip: string, prefixLength: number): SubnetInfo | null {
  const ipInt = parseIpv4(ip);
  if (ipInt === null || !Number.isInteger(prefixLength) || prefixLength < 1 || prefixLength > 32) {
    return null;
  }
  const mask = prefixToMaskInt(prefixLength);
  const net = (ipInt & mask) >>> 0;
  const bcast = (net | (~mask >>> 0)) >>> 0;
  const hostBits = 32 - prefixLength;
  const totalAddrs = Math.pow(2, hostBits);
  const usableHostCount = prefixLength >= 31 ? totalAddrs : Math.max(0, totalAddrs - 2);
  const firstUsable = prefixLength >= 31 ? net : (net + 1) >>> 0;
  const lastUsable = prefixLength >= 31 ? bcast : (bcast - 1) >>> 0;

  return {
    ip,
    prefixLength,
    netmask: formatIpv4(mask),
    networkAddress: formatIpv4(net),
    broadcastAddress: formatIpv4(bcast),
    firstUsableHost: formatIpv4(firstUsable),
    lastUsableHost: formatIpv4(lastUsable),
    usableHostCount,
    cidr: `${formatIpv4(net)}/${prefixLength}`,
  };
}

export function isSameSubnet(ipA: string, prefixA: number, ipB: string): boolean {
  const a = parseIpv4(ipA);
  const b = parseIpv4(ipB);
  if (a === null || b === null) return false;
  const mask = prefixToMaskInt(prefixA);
  return ((a & mask) >>> 0) === ((b & mask) >>> 0);
}

export function ipMatchesCidr(ip: string, cidr: string): boolean {
  const trimmed = cidr.trim();
  if (trimmed === '0.0.0.0/0' || trimmed.toLowerCase() === 'any') return true;
  const [netIp, prefixStr] = trimmed.split('/');
  const prefix = prefixStr ? Number(prefixStr) : 32;
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  const ipInt = parseIpv4(ip);
  const netInt = parseIpv4(netIp);
  if (ipInt === null || netInt === null) return false;
  if (prefix === 0) return true;
  const mask = prefixToMaskInt(prefix);
  return ((ipInt & mask) >>> 0) === ((netInt & mask) >>> 0);
}

export function parseCidrInput(cidr: string): { ip: string; prefixLength: number } | null {
  const parts = cidr.trim().split('/');
  if (parts.length !== 2) return null;
  const ip = parts[0].trim();
  const prefixLength = Number(parts[1]);
  if (!isValidIpv4(ip) || !Number.isInteger(prefixLength) || prefixLength < 1 || prefixLength > 30) {
    return null;
  }
  return { ip, prefixLength };
}
