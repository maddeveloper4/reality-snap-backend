# 🚨 Incident Report: GitHub Actions Deployment SSH Timeout (`i/o timeout`)

| **Metadata** | **Details** |
| :--- | :--- |
| **Repository** | `maddeveloper4/reality-snap-backend` |
| **Workflow** | `Deploy Reality Snap Backend` (`.github/workflows/deploy.yml`) |
| **Failed Job / Step** | `deploy` ➔ `Deploy to AWS EC2` (`appleboy/ssh-action@v1.2.0`) |
| **Failure Log** | `dial tcp ***:22: i/o timeout` (Exit code: 1) |
| **Duration Before Failure** | ~30 seconds (Default TCP connection timeout) |
| **Report Date** | October 2026 |

---

## 1. Executive Summary

During automated continuous deployment triggered by a commit/merge to the `main` branch, the GitHub Actions deployment workflow failed at the **"Deploy to AWS EC2"** step. 

The SSH client (`drone-ssh` inside `appleboy/ssh-action@v1.2.0`) attempted to open a TCP socket connection to port `22` of the target EC2 host (`${{ secrets.EC2_HOST }}`), but after waiting for 30 seconds, no TCP acknowledgement (`SYN-ACK`) was received. The connection was terminated with `i/o timeout`.

---

## 2. Technical Meaning of `dial tcp ***:22: i/o timeout`

When an SSH client initiates a connection, the following handshake stages occur:

```
[GitHub Actions Runner]                     [AWS Network / EC2]
         |                                           |
         |---- TCP SYN (Port 22) ------------------->|
         |                                           |  ❌ Dropped / Ignored (No SYN-ACK)
         |                                           |     (Security Group / Firewall / Down)
         | ... 30 seconds elapse ...                 |
         |                                           |
      TIMEOUT: dial tcp <HOST>:22: i/o timeout
```

### Key Diagnostic Distinction:
- **This is NOT an authentication/key error**: If the SSH private key (`EC2_SSH_KEY`) or username (`EC2_USERNAME`) were incorrect or unauthorized, the TCP connection would succeed first, and the error would read: `Permission denied (publickey)`.
- **This IS a network reachability / packet drop error**: The TCP SYN packet sent by the GitHub Actions runner never received a response and was silently dropped.

---

## 3. Root Cause Analysis (Why This Is Happening)

### 🔴 Cause 1: AWS EC2 Security Group Inbound Rules (Most Common — ~85% Probability)
* **The Problem:** In AWS EC2, the Security Group attached to your instance controls inbound traffic. Developers often restrict inbound SSH (Port 22) to **"My IP"** (their office or home ISP IP).
* **Why GitHub Actions Fails:** GitHub Actions runs on dynamic virtual machines hosted in Microsoft Azure / AWS data centers with constantly changing public IP addresses. When a GitHub Actions runner attempts to reach port 22, the AWS Security Group silently drops the packets because the runner's IP is not in the inbound whitelist.

---

### 🔴 Cause 2: Instance Stopped/Restarted Without an Elastic IP (High Probability)
* **The Problem:** By default, AWS standard EC2 instances get a **dynamic public IPv4 address**. Every time the EC2 instance is stopped and restarted:
  1. AWS releases the previous public IPv4 address.
  2. AWS assigns a completely new public IPv4 address.
* **Why GitHub Actions Fails:** If the GitHub repository secret `EC2_HOST` contains the old IP address, the runner attempts to connect to an IP address that no longer points to your EC2 instance (or is now unassigned), causing a 30-second timeout.

---

### 🔴 Cause 3: EC2 Instance is in `Stopped` or `Rebooting` State
* **The Problem:** If the EC2 instance was turned off or crashed due to Out-Of-Memory (OOM) or high CPU usage, the server is offline and cannot answer port 22.

---

### 🔴 Cause 4: Instance Deployed in a Private Subnet Without Public Routing
* **The Problem:** If the EC2 instance was created inside a private VPC subnet or without an Internet Gateway (`igw-xxxx`) route (`0.0.0.0/0 -> igw`), or without "Auto-assign public IPv4", external internet traffic cannot reach it directly.
* **Why GitHub Actions Fails:** If the GitHub secret `EC2_HOST` was configured with an internal private IP (e.g., `172.31.x.x` or `10.0.x.x`), GitHub Actions (which runs on the public internet) cannot route to private RFC 1918 addresses.

---

### 🔴 Cause 5: Value Formatting in GitHub Repository Secrets
* **The Problem:** The secret `EC2_HOST` in GitHub repository settings must be **only** the bare IP address or domain (e.g., `54.210.12.34` or `ec2-54-210-12-34.compute-1.amazonaws.com`).
* **Common Mistakes:**
  - Prefixing with protocol: `ssh://54.210.12.34` ❌
  - Including username: `ubuntu@54.210.12.34` ❌
  - Trailing spaces or newlines when copied into GitHub Secrets ❌

---

### 🔴 Cause 6: OS-Level Firewall (`ufw` or `iptables`)
* **The Problem:** If Ubuntu's `ufw` (Uncomplicated Firewall) was enabled on the instance (`sudo ufw enable`) without allowing port 22 (`sudo ufw allow 22/tcp`), the operating system kernel itself rejects incoming SSH packets.

---

## 4. Step-by-Step Resolution Guide

### Step 1: Verify EC2 Instance State & Public IP
1. Log in to the [AWS Management Console](https://console.aws.amazon.com/ec2/).
2. Navigate to **EC2 ➔ Instances**.
3. Select your backend instance:
   - Check **Instance state**: Must be **Running** (green).
   - Check **Public IPv4 address**: Note the exact IP (e.g., `3.80.xxx.xxx`).

---

### Step 2: Assign an Elastic IP (Mandatory for Stable Deployments)
To prevent your IP from changing on every reboot:
1. In EC2 Console left menu, go to **Network & Security ➔ Elastic IPs**.
2. Click **Allocate Elastic IP address** ➔ Click **Allocate**.
3. Select the allocated Elastic IP ➔ Click **Actions ➔ Associate Elastic IP address**.
4. Choose **Instance** and select your `reality-snap-backend` EC2 instance.
5. Click **Associate**.
6. Copy this Elastic IP address.

---

### Step 3: Configure EC2 Security Group Inbound Rules
1. In the EC2 Instance details page, click on the **Security** tab.
2. Click the link under **Security groups** (e.g., `launch-wizard-1` or `sg-0123456789abcdef`).
3. Click **Edit inbound rules**.
4. Ensure an SSH rule exists:
   - **Type:** `SSH`
   - **Protocol:** `TCP`
   - **Port range:** `22`
   - **Source:**
     - **Option A (Standard for SSH Action):** Select `Anywhere-IPv4` (`0.0.0.0/0`).
       > 🔒 *Security Note:* While opening port 22 to `0.0.0.0/0` allows GitHub Actions to reach the port, ensure password authentication is disabled in `/etc/ssh/sshd_config` and only private key authentication is accepted (standard AWS EC2 default).
5. Click **Save rules**.

---

### Step 4: Verify and Update GitHub Repository Secrets
1. Go to your GitHub repository: `https://github.com/maddeveloper4/reality-snap-backend`.
2. Go to **Settings ➔ Secrets and variables ➔ Actions**.
3. Check and update the following secrets:
   - `EC2_HOST`: The exact **Public IPv4 / Elastic IP** (e.g., `3.84.152.91`). *No `http://`, no `ssh://`, no username, no trailing whitespace.*
   - `EC2_USERNAME`: Usually `ubuntu` (for Ubuntu AMI) or `ec2-user` (for Amazon Linux).
   - `EC2_SSH_KEY`: The entire content of your `.pem` private key file, including the headers:
     ```text
     -----BEGIN RSA PRIVATE KEY-----
     ...
     -----END RSA PRIVATE KEY-----
     ```
     *(Or `-----BEGIN OPENSSH PRIVATE KEY-----`)*

---

### Step 5: Test Connectivity from Your Local Terminal
Before re-running GitHub Actions, test from your local terminal (PowerShell or Bash):

```bash
# Test 1: Check if port 22 is reachable (TCP ping)
Test-NetConnection -ComputerName <YOUR_EC2_PUBLIC_IP> -Port 22

# Test 2: Connect via SSH using your private key
ssh -i /path/to/your-key.pem ubuntu@<YOUR_EC2_PUBLIC_IP>
```

If `Test-NetConnection` returns `TcpTestSucceeded: True`, the network path is open and GitHub Actions will succeed.

---

## 5. ⚠️ Secondary Defect Discovered in `deploy.yml`

While auditing `.github/workflows/deploy.yml`, an additional bug was identified that will cause the deployment to **fail immediately after the SSH connection is established**:

### The Problem in `.github/workflows/deploy.yml` (Line 24):
```yaml
pm2 restart reality-snap-backend --update-env || pm2 start dist/main.js --name reality-snap-backend
```

### The Actual Entry Point in `package.json`:
```json
"main": "dist/server.js",
"scripts": {
  "build": "tsc -p tsconfig.build.json",
  "start": "node dist/server.js"
}
```

The compiled output entry point is **`dist/server.js`**, NOT `dist/main.js`. If PM2 has not yet registered the process or needs to start fresh, it will attempt to execute `dist/main.js`, which does not exist, causing a crash.

### Recommended Fix for `.github/workflows/deploy.yml`:
```diff
- pm2 restart reality-snap-backend --update-env || pm2 start dist/main.js --name reality-snap-backend
+ pm2 restart reality-snap-backend --update-env || pm2 start dist/server.js --name reality-snap-backend
```

---

## 6. Long-Term Architectural Recommendation

While configuring port 22 on `0.0.0.0/0` solves the immediate blocker, the recommended production pattern for AWS EC2 deployments is:

### GitHub Actions Self-Hosted Runner on EC2 (Best Practice)
1. Install a **Self-Hosted GitHub Runner** directly on the EC2 instance.
2. The runner maintains an outbound WebSocket connection to GitHub.
3. **Benefits:**
   - **Zero open inbound ports:** Port 22 can be completely closed to the public internet.
   - **No SSH keys in GitHub Secrets:** The deployment executes locally on the machine.
   - **100% immune to `i/o timeout` errors.**
