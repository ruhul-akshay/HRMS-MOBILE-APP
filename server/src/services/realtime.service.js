/**
 * Real-time Server-Sent Events (SSE) Synchronization Hub
 * Broadcasts data changes (employee updates, document verification, payroll sync)
 * in real-time across all connected clients and modules within each organization.
 */

class RealtimeHub {
  constructor() {
    // Map of companyId -> Set of client objects { id, userId, role, res }
    this.clients = new Map();
    this.heartbeatInterval = null;
    this.initHeartbeat();
  }

  initHeartbeat() {
    if (this.heartbeatInterval) return;
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 25000);
    if (this.heartbeatInterval.unref) {
      this.heartbeatInterval.unref();
    }
  }

  sendHeartbeat() {
    for (const [companyId, clientSet] of this.clients.entries()) {
      for (const client of clientSet) {
        try {
          client.res.write(': heartbeat\n\n');
        } catch (err) {
          this.removeClient(companyId, client);
        }
      }
    }
  }

  addClient(companyId, user, res) {
    const normalizedCompanyId = typeof companyId === 'object' && companyId?._id ? companyId._id : companyId;
    const isSuperAdmin = user?.role === 'super_admin';
    const key = normalizedCompanyId ? String(normalizedCompanyId) : (isSuperAdmin ? 'super_admin_global' : 'unassigned');
    if (!this.clients.has(key)) {
      this.clients.set(key, new Set());
    }

    const clientObj = {
      id: `${user.id || user._id}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      userId: String(user.id || user._id),
      role: user.role,
      companyId: normalizedCompanyId ? String(normalizedCompanyId) : null,
      res
    };

    this.clients.get(key).add(clientObj);

    // Initial connection ack
    try {
      res.write(`event: connected\ndata: ${JSON.stringify({
        message: 'Real-time synchronization connected',
        clientId: clientObj.id,
        timestamp: new Date().toISOString()
      })}\n\n`);
    } catch (e) {
      // ignore
    }

    // Cleanup on disconnect
    res.on('close', () => {
      this.removeClient(key, clientObj);
    });

    return clientObj;
  }

  removeClient(companyId, clientObj) {
    const normalizedCompanyId = typeof companyId === 'object' && companyId?._id ? companyId._id : companyId;
    const key = normalizedCompanyId ? String(normalizedCompanyId) : 'unassigned';
    for (const candidateKey of new Set([key, 'super_admin_global', 'unassigned'])) {
      if (this.clients.has(candidateKey)) {
        const set = this.clients.get(candidateKey);
        set.delete(clientObj);
        if (set.size === 0) {
          this.clients.delete(candidateKey);
        }
      }
    }
  }

  /**
   * Broadcast an event to all connected clients in a tenant organization
   */
  broadcastToCompany(companyId, eventName, payload) {
    const normalizedCompanyId = typeof companyId === 'object' && companyId?._id ? companyId._id : companyId;
    if (!normalizedCompanyId) return;

    const keys = [String(normalizedCompanyId), 'super_admin_global'];

    const message = `event: ${eventName}\ndata: ${JSON.stringify({
      event: eventName,
      data: payload,
      timestamp: new Date().toISOString()
    })}\n\n`;

    for (const key of keys) {
      const clientSet = this.clients.get(key);
      if (clientSet) {
        for (const client of clientSet) {
          if (key === 'super_admin_global' && client.role !== 'super_admin') continue;
          try {
            client.res.write(message);
          } catch (err) {
            this.removeClient(key, client);
          }
        }
      }
    }
  }

  /**
   * Send an event to a specific user
   */
  sendToUser(userId, eventName, payload) {
    const uid = String(userId);
    const message = `event: ${eventName}\ndata: ${JSON.stringify({
      event: eventName,
      data: payload,
      timestamp: new Date().toISOString()
    })}\n\n`;

    for (const [companyId, clientSet] of this.clients.entries()) {
      for (const client of clientSet) {
        if (client.userId === uid) {
          try {
            client.res.write(message);
          } catch (err) {
            this.removeClient(companyId, client);
          }
        }
      }
    }
  }
}

function keyNotIn(arr, val) {
  return !arr.includes(val);
}

const realtimeHub = new RealtimeHub();
export default realtimeHub;
