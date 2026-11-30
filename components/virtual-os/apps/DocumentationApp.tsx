'use client';

import React, { useState } from 'react';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { PERMISSION_SIMPLIFICATIONS_NOTE } from '@/core/virtual-os/filesystem/Permissions';
import { PACKET_ASSUMPTION_NOTE } from '@/core/virtual-os/networking/NetworkEngine';

const LINUX_DIRECTORY_GUIDE: ReadonlyArray<{ path: string; purpose: string }> = [
  { path: '/', purpose: 'Virtual POSIX root directory for Flipper One SimOS' },
  { path: '/home/user', purpose: 'Default educational user workspace and checklists' },
  { path: '/mnt/flipper-vfs', purpose: 'Bidirectional bridge to Phase 2 virtual device storage' },
  { path: '/etc', purpose: 'System release, hosts, resolver, and interface configurations' },
  { path: '/var/log', purpose: 'Simulated kernel and service syslog entries' },
  { path: '/proc & /sys', purpose: 'Read-only synthetic CPU, memory, and virtual hardware state' },
  { path: '/usr/bin', purpose: 'Allowlisted educational command stubs' },
  { path: '/root', purpose: 'Owner-only 0700 virtual root home for permission labs' },
  { path: '/tmp', purpose: 'Temporary scratch space inside browser memory' },
];

export function DocumentationApp() {
  const [section, setSection] = useState<'fhs' | 'permissions' | 'network' | 'safety'>('fhs');

  return (
    <div className="flex h-full flex-col bg-[#0D1218] text-slate-100 text-xs">
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-[#121821] px-3 py-2">
        {[
          { id: 'fhs', label: 'Linux Directory Tree' },
          { id: 'permissions', label: 'POSIX Permissions' },
          { id: 'network', label: 'Network & Packets' },
          { id: 'safety', label: 'Isolation Charter' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id as typeof section)}
            className={`rounded px-2.5 py-1 text-[11px] font-medium ${
              section === tab.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {section === 'fhs' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <BookOpen className="h-4 w-4 text-emerald-400" />
              <span>Linux-Inspired Directory Hierarchy</span>
            </div>
            <p className="text-[11px] text-slate-400">
              All directories below live purely inside browser memory, with /mnt/flipper-vfs mounted directly to the Phase 2 Virtual Filesystem.
            </p>
            <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-[#10161D]">
              {LINUX_DIRECTORY_GUIDE.map((item) => (
                <div key={item.path} className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 px-3 py-2">
                  <span className="w-28 shrink-0 font-mono text-emerald-300">{item.path}</span>
                  <span className="text-slate-300">{item.purpose}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'permissions' && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Simplified POSIX Permissions Model</h3>
            <p className="text-slate-300 leading-relaxed">{PERMISSION_SIMPLIFICATIONS_NOTE}</p>
            <div className="rounded-lg border border-slate-800 bg-[#10161D] p-3 font-mono space-y-1 text-[11px] text-slate-300">
              <div>chmod 755 script.sh  → rwxr-xr-x (owner rwx, group rx, other rx)</div>
              <div>chmod 644 note.txt   → rw-r--r-- (owner rw, group r, other r)</div>
              <div>chmod 600 secret.txt → rw------- (owner only)</div>
            </div>
          </div>
        )}

        {section === 'network' && (
          <div className="space-y-3">
            <h3 className="text-sm font-medium">Synthetic Network & Packet Engine</h3>
            <p className="text-slate-300 leading-relaxed">{PACKET_ASSUMPTION_NOTE}</p>
            <p className="text-slate-400 text-[11px]">
              Use Network Studio to test IPv4 CIDR subnetting, DHCP pools, DNS A/AAAA lookups, firewall rules, Ping, and Traceroute.
            </p>
          </div>
        )}

        {section === 'safety' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Strict Browser Isolation</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>Flipper One Virtual OS is a controlled browser simulation inspired by Flipper One concepts — not a real Linux kernel or OS install.</li>
              <li>Virtual Terminal accepts only allowlisted educational commands; shell sub-execution, pipes, and host OS access do not exist.</li>
              <li>Wi-Fi and BLE operate strictly on local synthetic fixtures and never scan, transmit, capture credentials, or interact with nearby radios.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
