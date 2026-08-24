/**
 * CloudKillChain — Realistic Cloud Infrastructure & Attack Path Dataset
 * Models AWS/K8s cloud assets, IAM roles, CVE vulnerabilities, and Crown Jewels.
 */

const nodes = {
  threatActors: [
    { id: 'TA01', name: 'Ransomware Cartel (FIN7)', type: 'ThreatActor', threatLevel: 'CRITICAL', motivation: 'Financial Extortion / Data Theft', origin: 'External Internet' },
    { id: 'TA02', name: 'Nation-State APT (Lazarus)', type: 'ThreatActor', threatLevel: 'CRITICAL', motivation: 'Espionage & Supply Chain Tampering', origin: 'External Tor Exit Node' },
    { id: 'TA03', name: 'Compromised Insider (Contractor)', type: 'ThreatActor', threatLevel: 'HIGH', motivation: 'Credential Misuse / Data Leak', origin: 'Internal VPN Subnet' }
  ],

  vulnerabilities: [
    { id: 'CVE01', name: 'CVE-2024-3094 (XZ Backdoor RCE)', type: 'Vulnerability', cvss: 10.0, severity: 'CRITICAL', description: 'Remote code execution via compromised upstream library in public ingress.' },
    { id: 'CVE02', name: 'CVE-2023-4863 (Heap Buffer Overflow)', type: 'Vulnerability', cvss: 8.8, severity: 'HIGH', description: 'WebP image processing heap overflow allowing arbitrary shell execution.' },
    { id: 'CVE03', name: 'Hardcoded AWS STS Token in ConfigMap', type: 'Vulnerability', cvss: 9.1, severity: 'CRITICAL', description: 'Unencrypted IAM temporary credentials leaked in Kubernetes manifest.' },
    { id: 'CVE04', name: 'SSRF in Analytics Webhook Dispatcher', type: 'Vulnerability', cvss: 8.6, severity: 'HIGH', description: 'Server-side request forgery exposing AWS EC2 metadata service (IMDSv1).' }
  ],

  entrypoints: [
    { id: 'EP01', name: 'Public API Gateway (Kong/Nginx)', type: 'Entrypoint', exposure: 'PUBLIC_INTERNET', ip: '54.210.88.12', port: 443, cloudProvider: 'AWS (us-east-1)' },
    { id: 'EP02', name: 'Jenkins CI/CD Build Server', type: 'Entrypoint', exposure: 'PUBLIC_WITH_AUTH', ip: '34.192.45.10', port: 8080, cloudProvider: 'AWS (us-east-1)' },
    { id: 'EP03', name: 'Customer Portal Web Ingress', type: 'Entrypoint', exposure: 'PUBLIC_INTERNET', ip: '52.90.112.55', port: 443, cloudProvider: 'AWS (us-east-1)' }
  ],

  computeAssets: [
    { id: 'VM01', name: 'Payment Microservice Pod (EKS)', type: 'ComputeAsset', env: 'Production', zone: 'us-east-1a', runtime: 'Kubernetes Container (Node.js)' },
    { id: 'VM02', name: 'Analytics Worker Node (EC2)', type: 'ComputeAsset', env: 'Production', zone: 'us-east-1b', runtime: 'Ubuntu Linux 22.04 LTS' },
    { id: 'VM03', name: 'CI/CD Pipeline Runner (Docker)', type: 'ComputeAsset', env: 'Internal DevOps', zone: 'us-east-1c', runtime: 'Docker Engine' },
    { id: 'VM04', name: 'Internal Bastion Host', type: 'ComputeAsset', env: 'Management', zone: 'us-east-1a', runtime: 'Hardened Alpine Linux' },
    { id: 'VM05', name: 'Customer Auth Lambda Function', type: 'ComputeAsset', env: 'Production', zone: 'Serverless', runtime: 'NodeJS 20.x' }
  ],

  identityRoles: [
    { id: 'IAM01', name: 'EKS-Pod-ServiceAccount-Role', type: 'IdentityRole', permissions: 's3:GetObject, sqs:*', privilegeLevel: 'Standard' },
    { id: 'IAM02', name: 'EC2-Analytics-InstanceProfile', type: 'IdentityRole', permissions: 's3:*, iam:PassRole, sts:AssumeRole', privilegeLevel: 'Elevated (Toxic Combination)' },
    { id: 'IAM03', name: 'DevOps-Terraform-SuperAdmin', type: 'IdentityRole', permissions: '*:* (Full AdministratorAccess)', privilegeLevel: 'CRITICAL_ADMIN' },
    { id: 'IAM04', name: 'K8s-Cluster-Admin-Token', type: 'IdentityRole', permissions: 'k8s-api:cluster-admin', privilegeLevel: 'CRITICAL_ADMIN' }
  ],

  dataAssets: [
    { id: 'DB01', name: 'Production PostgreSQL (Customer PII)', type: 'DataAsset', isCrownJewel: true, sensitivity: 'CRITICAL', recordCount: '4.8M Users', encrypted: true },
    { id: 'DB02', name: 'AWS Secrets Manager (Master Stripe Keys)', type: 'DataAsset', isCrownJewel: true, sensitivity: 'CRITICAL', recordCount: '128 Secrets', encrypted: true },
    { id: 'DB03', name: 'S3 Bucket: raw-financial-records', type: 'DataAsset', isCrownJewel: true, sensitivity: 'HIGH', recordCount: '1.2 TB', encrypted: false },
    { id: 'DB04', name: 'Audit Logs Elasticsearch Cluster', type: 'DataAsset', isCrownJewel: false, sensitivity: 'INTERNAL', recordCount: '500 GB', encrypted: true }
  ]
};

const relationships = [
  // Threat Actor -> Exploits Vulnerability
  { from: 'TA01', to: 'CVE01', type: 'EXPLOITS', properties: { technique: 'T1190 Exploit Public-Facing Application', confidence: 0.95 } },
  { from: 'TA01', to: 'CVE04', type: 'EXPLOITS', properties: { technique: 'T1552 Unsecured Credentials', confidence: 0.90 } },
  { from: 'TA02', to: 'CVE03', type: 'EXPLOITS', properties: { technique: 'T1550 Use Alternate Authentication Material', confidence: 0.98 } },
  { from: 'TA03', to: 'EP02', type: 'HAS_ACCESS', properties: { permission: 'Developer SSH Access', legitimate: true } },

  // Vulnerability -> Affects Ingress / Compute
  { from: 'CVE01', to: 'EP01', type: 'AFFECTS', properties: { severity: 'CRITICAL', cvss: 10.0 } },
  { from: 'CVE04', to: 'EP03', type: 'AFFECTS', properties: { severity: 'HIGH', cvss: 8.6 } },
  { from: 'CVE03', to: 'VM01', type: 'AFFECTS', properties: { severity: 'CRITICAL', cvss: 9.1 } },
  { from: 'CVE02', to: 'VM02', type: 'AFFECTS', properties: { severity: 'HIGH', cvss: 8.8 } },

  // Ingress -> Routes to Compute
  { from: 'EP01', to: 'VM01', type: 'ROUTES_TRAFFIC_TO', properties: { protocol: 'gRPC', port: 50051 } },
  { from: 'EP03', to: 'VM02', type: 'ROUTES_TRAFFIC_TO', properties: { protocol: 'HTTP', port: 80 } },
  { from: 'EP02', to: 'VM03', type: 'CONTROLS', properties: { role: 'Build Dispatcher' } },

  // Compute -> Assumes IAM Role
  { from: 'VM01', to: 'IAM01', type: 'ASSUMES_ROLE', properties: { authType: 'OIDC ServiceAccount Token' } },
  { from: 'VM02', to: 'IAM02', type: 'ASSUMES_ROLE', properties: { authType: 'EC2 Metadata IMDSv1 InstanceProfile' } },
  { from: 'VM03', to: 'IAM03', type: 'ASSUMES_ROLE', properties: { authType: 'Stored CI/CD Secret' } },

  // Lateral Movement between Compute
  { from: 'VM01', to: 'VM02', type: 'LATERAL_MOVE', properties: { vector: 'Kubernetes Internal VPC Peering', port: 22 } },
  { from: 'VM02', to: 'VM04', type: 'LATERAL_MOVE', properties: { vector: 'Internal Subnet SSH Jump', port: 22 } },
  { from: 'VM04', to: 'VM01', type: 'LATERAL_MOVE', properties: { vector: 'Admin Port Forwarding', port: 6443 } },

  // IAM Role -> Privilege Escalation (Toxic Combination)
  { from: 'IAM02', to: 'IAM03', type: 'ESCALATES_TO', properties: { exploit: 'iam:PassRole + sts:AssumeRole Privilege Escalation vector' } },
  { from: 'IAM01', to: 'IAM04', type: 'ESCALATES_TO', properties: { exploit: 'EKS Token ClusterRoleBinding misconfiguration' } },

  // IAM Role / Compute -> Can Read / Can Exfiltrate Crown Jewels
  { from: 'IAM01', to: 'DB03', type: 'CAN_READ', properties: { access: 'GetObject, ListBucket' } },
  { from: 'IAM02', to: 'DB03', type: 'CAN_READ', properties: { access: 'Full S3 Read/Write' } },
  { from: 'IAM03', to: 'DB01', type: 'CAN_READ', properties: { access: 'RDS Master Superuser' } },
  { from: 'IAM03', to: 'DB02', type: 'CAN_READ', properties: { access: 'GetSecretValue (*)' } },
  { from: 'IAM04', to: 'DB01', type: 'CAN_READ', properties: { access: 'Full DB Admin' } },
  { from: 'VM01', to: 'DB01', type: 'CONNECTS_TO', properties: { port: 5432, protocol: 'Postgres SSL' } },
  { from: 'VM02', to: 'DB04', type: 'WRITES_LOGS_TO', properties: { port: 9200 } }
];

module.exports = {
  nodes,
  relationships
};
