import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng } from 'html-to-image';
import {
  Cloud,
  Database,
  Download,
  Globe,
  HardDrive,
  Laptop,
  Lock,
  RotateCcw,
  Server,
  Shield,
} from 'lucide-react';
import type { ServiceModelName } from '../types';
import { useToast } from './ToastProvider';

interface ArchNodeData {
  label: string;
  subtitle: string;
  role: string;
  details: string;
  icon: 'client' | 'cdn' | 'frontend' | 'gateway' | 'server' | 'auth' | 'db' | 'storage';
  accent: string;
  [key: string]: unknown;
}

const ICONS = {
  client: Laptop,
  cdn: Globe,
  frontend: Cloud,
  gateway: Shield,
  server: Server,
  auth: Lock,
  db: Database,
  storage: HardDrive,
};

function ArchNode({ data }: NodeProps<Node<ArchNodeData>>) {
  const Icon = ICONS[data.icon] || Server;
  return (
    <div
      className="min-w-[162px] rounded-xl border bg-white/95 dark:bg-[#101827]/95 px-3.5 py-2.5 shadow-lg transition-transform hover:scale-[1.02]"
      style={{ borderColor: data.accent }}
    >
      <Handle type="target" position={Position.Left} className="!bg-[#00D9FF] !h-2 !w-2" />
      <div className="flex items-center gap-2.5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${data.accent}22`, color: data.accent }}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate font-display text-xs font-bold text-slate-900 dark:text-white">
            {data.label}
          </div>
          <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
            {data.subtitle}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-[#8B5CF6] !h-2 !w-2" />
    </div>
  );
}

const nodeTypes = { arch: ArchNode };

function buildTopology(model: ServiceModelName): { nodes: Node<ArchNodeData>[]; edges: Edge[] } {
  const baseNodes: Node<ArchNodeData>[] =
    model === 'IaaS'
      ? [
          { id: 'client', type: 'arch', position: { x: 20, y: 150 }, data: { label: 'User Browser / App', subtitle: 'HTTPS Client', role: 'Client', details: 'End users connect over TLS 1.3.', icon: 'client', accent: '#00D9FF' } },
          { id: 'cdn', type: 'arch', position: { x: 240, y: 150 }, data: { label: 'CDN & WAF', subtitle: 'Edge Cache / DDoS', role: 'Edge', details: 'Absorbs static traffic and cuts egress cost.', icon: 'cdn', accent: '#38BDF8' } },
          { id: 'gateway', type: 'arch', position: { x: 460, y: 150 }, data: { label: 'Load Balancer / VPC', subtitle: 'Nginx / ALB Ingress', role: 'Gateway', details: 'Routes traffic across isolated subnets.', icon: 'gateway', accent: '#8B5CF6' } },
          { id: 'server', type: 'arch', position: { x: 690, y: 70 }, data: { label: 'Auto-Scaling VMs', subtitle: 'EC2 / Compute Engine', role: 'Compute', details: 'Full OS & runtime control; customer handles patching.', icon: 'server', accent: '#00D9FF' } },
          { id: 'auth', type: 'arch', position: { x: 690, y: 230 }, data: { label: 'IAM & Auth Service', subtitle: 'JWT / OAuth2 / RBAC', role: 'Security', details: 'Controls service-to-service and user access.', icon: 'auth', accent: '#10B981' } },
          { id: 'db', type: 'arch', position: { x: 930, y: 70 }, data: { label: 'Clustered Database', subtitle: 'PostgreSQL / Self-or-RDS', role: 'Database', details: 'Persistent relational storage with automated backups.', icon: 'db', accent: '#F59E0B' } },
          { id: 'storage', type: 'arch', position: { x: 930, y: 230 }, data: { label: 'Block & Object Storage', subtitle: 'EBS / S3 Lifecycle', role: 'Storage', details: 'Stores logs, backups, media, and cold archives.', icon: 'storage', accent: '#8B5CF6' } },
        ]
      : model === 'SaaS'
        ? [
            { id: 'client', type: 'arch', position: { x: 40, y: 145 }, data: { label: 'Team Browsers', subtitle: 'Web & Mobile Access', role: 'Client', details: 'Zero local install; sign in from any device.', icon: 'client', accent: '#00D9FF' } },
            { id: 'auth', type: 'arch', position: { x: 300, y: 145 }, data: { label: 'SSO & MFA', subtitle: 'Role-Based Access', role: 'Identity', details: 'Customer manages user seats, permissions, and MFA.', icon: 'auth', accent: '#10B981' } },
            { id: 'frontend', type: 'arch', position: { x: 560, y: 145 }, data: { label: 'Vendor SaaS Platform', subtitle: 'Multi-Tenant App', role: 'SaaS Core', details: 'Provider runs code, patching, scaling, and uptime SLAs.', icon: 'frontend', accent: '#8B5CF6' } },
            { id: 'storage', type: 'arch', position: { x: 830, y: 80 }, data: { label: 'Managed Cloud Data', subtitle: 'Encrypted Exports', role: 'Data', details: 'Data stored by vendor; schedule regular backups/exports.', icon: 'db', accent: '#F59E0B' } },
            { id: 'gateway', type: 'arch', position: { x: 830, y: 210 }, data: { label: 'Webhooks & APIs', subtitle: 'External Integrations', role: 'Integration', details: 'Connects CRM, billing, email, or analytics tools.', icon: 'cdn', accent: '#38BDF8' } },
          ]
        : [
            { id: 'client', type: 'arch', position: { x: 20, y: 150 }, data: { label: 'User Browser', subtitle: 'React / Mobile Client', role: 'Client', details: 'Interacts with hosted frontend over HTTPS.', icon: 'client', accent: '#00D9FF' } },
            { id: 'frontend', type: 'arch', position: { x: 245, y: 80 }, data: { label: 'Managed Frontend', subtitle: 'Vercel / Static CDN', role: 'Frontend', details: 'Global edge delivery with zero server management.', icon: 'frontend', accent: '#38BDF8' } },
            { id: 'server', type: 'arch', position: { x: 485, y: 150 }, data: { label: 'Managed App Platform', subtitle: 'Render / Cloud Run', role: 'Backend API', details: 'Provider handles OS patches, scaling, and TLS.', icon: 'server', accent: '#8B5CF6' } },
            { id: 'auth', type: 'arch', position: { x: 730, y: 55 }, data: { label: 'Managed Auth', subtitle: 'Supabase Auth / JWT', role: 'Security', details: 'Secure registration, login, and token verification.', icon: 'auth', accent: '#10B981' } },
            { id: 'db', type: 'arch', position: { x: 730, y: 155 }, data: { label: 'Managed PostgreSQL', subtitle: 'Supabase / Cloud SQL', role: 'Database', details: 'Automated backups and Row Level Security (RLS).', icon: 'db', accent: '#F59E0B' } },
            { id: 'storage', type: 'arch', position: { x: 730, y: 255 }, data: { label: 'Object Storage', subtitle: 'Supabase Storage / S3', role: 'Storage', details: 'Private per-user buckets for exported reports.', icon: 'storage', accent: '#00D9FF' } },
          ];

  const edgeStyle = { stroke: '#00D9FF', strokeWidth: 2 };
  const baseEdges: Edge[] =
    model === 'IaaS'
      ? [
          { id: 'e1', source: 'client', target: 'cdn', animated: true, style: edgeStyle },
          { id: 'e2', source: 'cdn', target: 'gateway', animated: true, style: edgeStyle },
          { id: 'e3', source: 'gateway', target: 'server', animated: true, style: edgeStyle },
          { id: 'e4', source: 'gateway', target: 'auth', style: { stroke: '#10B981', strokeWidth: 1.8 } },
          { id: 'e5', source: 'server', target: 'db', animated: true, style: { stroke: '#F59E0B', strokeWidth: 2 } },
          { id: 'e6', source: 'server', target: 'storage', style: { stroke: '#8B5CF6', strokeWidth: 1.8 } },
        ]
      : model === 'SaaS'
        ? [
            { id: 'e1', source: 'client', target: 'auth', animated: true, style: edgeStyle },
            { id: 'e2', source: 'auth', target: 'frontend', animated: true, style: { stroke: '#10B981', strokeWidth: 2 } },
            { id: 'e3', source: 'frontend', target: 'storage', animated: true, style: { stroke: '#F59E0B', strokeWidth: 2 } },
            { id: 'e4', source: 'frontend', target: 'gateway', style: { stroke: '#38BDF8', strokeWidth: 1.8 } },
          ]
        : [
            { id: 'e1', source: 'client', target: 'frontend', animated: true, style: edgeStyle },
            { id: 'e2', source: 'frontend', target: 'server', animated: true, style: edgeStyle },
            { id: 'e3', source: 'client', target: 'server', style: { stroke: '#8B5CF6', strokeWidth: 1.5, strokeDasharray: '4 4' } },
            { id: 'e4', source: 'server', target: 'auth', style: { stroke: '#10B981', strokeWidth: 1.8 } },
            { id: 'e5', source: 'server', target: 'db', animated: true, style: { stroke: '#F59E0B', strokeWidth: 2 } },
            { id: 'e6', source: 'server', target: 'storage', style: { stroke: '#00D9FF', strokeWidth: 1.8 } },
          ];

  return { nodes: baseNodes, edges: baseEdges };
}

interface ArchitectureCanvasProps {
  model: ServiceModelName;
  caption?: string;
}

export function ArchitectureCanvas({ model, caption }: ArchitectureCanvasProps) {
  const initial = useMemo(() => buildTopology(model), [model]);
  const [nodes, setNodes, onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const [selected, setSelected] = useState<ArchNodeData | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Keep layout synced cleanly via effect when model prop switches
  const prevModelRef = useRef(model);
  useEffect(() => {
    if (prevModelRef.current !== model) {
      prevModelRef.current = model;
      const next = buildTopology(model);
      setNodes(next.nodes);
      setEdges(next.edges);
      setSelected(null);
    }
  }, [model, setNodes, setEdges]);

  const handleReset = useCallback(() => {
    const fresh = buildTopology(model);
    setNodes(fresh.nodes);
    setEdges(fresh.edges);
    setSelected(null);
    toast('Architecture layout reset.', 'info');
  }, [model, setNodes, setEdges, toast]);

  const handleExportPng = useCallback(async () => {
    if (!wrapRef.current) return;
    try {
      const dataUrl = await toPng(wrapRef.current, {
        backgroundColor: '#070B14',
        pixelRatio: 2,
        cacheBust: true,
        skipFonts: true,
      });
      const a = document.createElement('a');
      a.download = `cloudwise-${model.toLowerCase()}-architecture.png`;
      a.href = dataUrl;
      a.click();
      toast(`Exported ${model} proposed architecture PNG.`, 'success');
    } catch {
      toast('Could not export PNG in this browser.', 'error');
    }
  }, [model, toast]);

  return (
    <div className="glass-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Proposed User Architecture — {model} Blueprint
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {caption || 'Drag nodes to rearrange, scroll to zoom, or click any component to inspect. (Distinct from CloudWise’s own deployed stack.)'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 dark:bg-[#00D9FF] px-3 py-1.5 text-xs font-semibold text-white dark:text-[#070B14] hover:opacity-90 transition-opacity"
          >
            <Download className="h-3.5 w-3.5" /> Export PNG
          </button>
        </div>
      </div>

      <div ref={wrapRef} className="relative h-[360px] w-full bg-slate-50 dark:bg-[#070B14]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, node) => setSelected(node.data)}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.22 }}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="rgba(0, 217, 255, 0.14)" gap={24} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>

        {selected && (
          <div className="absolute bottom-3 left-3 max-w-xs rounded-xl border border-cyan-500/40 bg-white/95 dark:bg-[#101827]/95 p-3 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-display text-xs font-bold text-slate-900 dark:text-white">
                {selected.label}
              </span>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-cyan-500/15 text-cyan-700 dark:text-[#00D9FF]">
                {selected.role}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {selected.details}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
