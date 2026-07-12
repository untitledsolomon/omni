'use client';

import { useState, useEffect, useCallback } from 'react';
import { getBranding } from '@/lib/branding';
import { getGeofences, getAlerts, acknowledgeAlert, clearAlerts, GeofenceAlert } from '@/lib/geofence';
import { getImportedEntities } from '@/lib/importer';
import { exportToCSV, downloadFile, generateReport, ReportData } from '@/lib/exporter';

interface EntityCounts {
  flights: number;
  military: number;
  satellites: number;
  ships: number;
  quakes: number;
  imported: number;
}

export default function DashboardPage() {
  const branding = getBranding();
  const [counts, setCounts] = useState<EntityCounts>({
    flights: 0, military: 0, satellites: 0, ships: 0, quakes: 0, imported: 0,
  });
  const [alerts, setAlerts] = useState<GeofenceAlert[]>([]);
  const [geofenceCount, setGeofenceCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'overview' | 'alerts' | 'data' | 'reports'>('overview');

  const refreshData = useCallback(() => {
    setAlerts(getAlerts().slice(0, 100));
    setGeofenceCount(getGeofences().length);
    setCounts(prev => ({
      ...prev,
      imported: getImportedEntities().length,
    }));
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 5000);
    return () => clearInterval(interval);
  }, [refreshData]);

  // Listen for entity count updates from the main page
  useEffect(() => {
    const handler = (e: CustomEvent) => {
      if (e.detail) {
        setCounts(prev => ({ ...prev, ...e.detail }));
      }
    };
    window.addEventListener('omni-entity-update' as any, handler as any);
    return () => window.removeEventListener('omni-entity-update' as any, handler as any);
  }, []);

  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged).length;

  const handleExportReport = () => {
    const report: ReportData = {
      title: `${branding.appName} — Operational Report`,
      generatedAt: new Date().toISOString(),
      sections: [
        {
          title: 'System Overview',
          type: 'summary',
          content: `Active entities: ${Object.values(counts).reduce((a, b) => a + b, 0)} | Geofences: ${geofenceCount} | Active alerts: ${unacknowledgedAlerts}`,
        },
        {
          title: 'Entity Breakdown',
          type: 'table',
          headers: ['Type', 'Count'],
          rows: Object.entries(counts).map(([k, v]) => [k.charAt(0).toUpperCase() + k.slice(1), String(v)]),
        },
        {
          title: 'Recent Alerts',
          type: 'table',
          headers: ['Time', 'Geofence', 'Entity', 'Type', 'Status'],
          rows: alerts.slice(0, 20).map(a => [
            new Date(a.timestamp).toLocaleString(),
            a.geofenceName,
            a.entityLabel,
            a.type,
            a.acknowledged ? 'Acknowledged' : 'Active',
          ]),
        },
      ],
    };
    const html = generateReport(report);
    downloadFile(html, `omni-report-${Date.now()}.html`, 'text/html');
  };

  const handleExportCSV = () => {
    const headers = ['Type', 'Count', 'Last Updated'];
    const rows = Object.entries(counts).map(([k, v]) => [
      k.charAt(0).toUpperCase() + k.slice(1),
      String(v),
      lastUpdated.toLocaleString(),
    ]);
    exportToCSV(headers, rows, `omni-data-${Date.now()}.csv`);
  };

  const totalEntities = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a1628',
      color: '#e0e8f0',
      fontFamily: 'system-ui, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0d1f3c, #0a1628)',
        borderBottom: `1px solid ${branding.primaryColor}33`,
        padding: '20px 30px',
      }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', color: branding.primaryColor }}>
          {branding.appName} Dashboard
        </h1>
        <p style={{ margin: '5px 0 0', fontSize: '0.85rem', color: '#8899aa' }}>
          Last updated: {lastUpdated.toLocaleTimeString()}
        </p>
      </div>

      {/* Tab bar */}
      <div style={{ display: 'flex', borderBottom: '1px solid #1a2a4a', padding: '0 20px' }}>
        {(['overview', 'alerts', 'data', 'reports'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 20px',
              background: 'transparent',
              border: 'none',
              color: activeTab === tab ? branding.primaryColor : '#667788',
              borderBottom: activeTab === tab ? `2px solid ${branding.primaryColor}` : '2px solid transparent',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: activeTab === tab ? 600 : 400,
              textTransform: 'capitalize',
            }}
          >
            {tab}
            {tab === 'alerts' && unacknowledgedAlerts > 0 && (
              <span style={{
                background: '#ff4444',
                color: 'white',
                borderRadius: '10px',
                padding: '1px 7px',
                fontSize: '0.75rem',
                marginLeft: '6px',
              }}>
                {unacknowledgedAlerts}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ padding: '20px 30px' }}>
        {activeTab === 'overview' && (
          <>
            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '15px', marginBottom: '30px' }}>
              {[
                { label: 'Total Entities', value: totalEntities, color: branding.primaryColor },
                { label: 'Flights', value: counts.flights, color: '#ffaa00' },
                { label: 'Military', value: counts.military, color: '#ff4444' },
                { label: 'Satellites', value: counts.satellites, color: '#44aaff' },
                { label: 'Ships', value: counts.ships, color: '#44ffaa' },
                { label: 'Earthquakes', value: counts.quakes, color: '#ff8844' },
                { label: 'Imported', value: counts.imported, color: '#aa88ff' },
                { label: 'Geofences', value: geofenceCount, color: '#ff44aa' },
                { label: 'Active Alerts', value: unacknowledgedAlerts, color: unacknowledgedAlerts > 0 ? '#ff4444' : '#44ff88' },
              ].map(kpi => (
                <div key={kpi.label} style={{
                  background: '#0d1f3c',
                  border: `1px solid ${kpi.color}22`,
                  borderRadius: '10px',
                  padding: '18px',
                  textAlign: 'center',
                }}>
                  <div style={{ fontSize: '2rem', fontWeight: 700, color: kpi.color }}>
                    {kpi.value}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#8899aa', marginTop: '5px' }}>
                    {kpi.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div style={{
              background: '#0d1f3c',
              border: '1px solid #1a2a4a',
              borderRadius: '10px',
              padding: '20px',
            }}>
              <h3 style={{ margin: '0 0 15px', color: branding.primaryColor, fontSize: '1rem' }}>Quick Actions</h3>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button onClick={() => window.location.href = '/'}
                  style={actionBtnStyle(branding.primaryColor)}>
                  ← Open Globe View
                </button>
                <button onClick={handleExportReport}
                  style={actionBtnStyle(branding.primaryColor)}>
                  📄 Export Report
                </button>
                <button onClick={handleExportCSV}
                  style={actionBtnStyle(branding.primaryColor)}>
                  📊 Export CSV
                </button>
                <button onClick={() => { clearAlerts(); refreshData(); }}
                  style={{ ...actionBtnStyle('#ff4444'), background: '#ff444411' }}>
                  🗑 Clear Alerts
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'alerts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0, color: branding.primaryColor, fontSize: '1rem' }}>
                Geofence Alerts ({alerts.length})
              </h3>
              <button onClick={() => { clearAlerts(); refreshData(); }}
                style={{ ...actionBtnStyle('#ff4444'), padding: '6px 14px', fontSize: '0.8rem' }}>
                Clear All
              </button>
            </div>
            {alerts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#556677' }}>
                No alerts yet. Create a geofence on the globe view to start monitoring.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {alerts.map(alert => (
                  <div key={alert.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: alert.acknowledged ? '#0d1f3c' : '#1a2a4a',
                    border: `1px solid ${alert.acknowledged ? '#1a2a4a' : branding.primaryColor}44`,
                    borderRadius: '8px',
                    padding: '12px 16px',
                    opacity: alert.acknowledged ? 0.6 : 1,
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                        {alert.entityLabel}
                        <span style={{
                          display: 'inline-block',
                          marginLeft: '8px',
                          padding: '1px 8px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          background: alert.type === 'enter' ? '#44ff8833' : '#ff884433',
                          color: alert.type === 'enter' ? '#44ff88' : '#ff8844',
                        }}>
                          {alert.type}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#8899aa', marginTop: '3px' }}>
                        {alert.geofenceName} — {new Date(alert.timestamp).toLocaleString()}
                      </div>
                    </div>
                    {!alert.acknowledged && (
                      <button onClick={() => { acknowledgeAlert(alert.id); refreshData(); }}
                        style={{
                          background: 'transparent',
                          border: `1px solid ${branding.primaryColor}`,
                          color: branding.primaryColor,
                          borderRadius: '6px',
                          padding: '4px 12px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                        }}>
                        Acknowledge
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'data' && (
          <div>
            <h3 style={{ margin: '0 0 15px', color: branding.primaryColor, fontSize: '1rem' }}>
              Data Sources
            </h3>
            <div style={{
              background: '#0d1f3c',
              border: '1px solid #1a2a4a',
              borderRadius: '10px',
              overflow: 'hidden',
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1a2a4a' }}>
                    <th style={thStyle}>Source</th>
                    <th style={thStyle}>Entities</th>
                    <th style={thStyle}>Status</th>
                    <th style={thStyle}>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: 'Flights (ADS-B)', count: counts.flights, status: 'Active', color: '#ffaa00' },
                    { name: 'Military (ADS-B)', count: counts.military, status: 'Active', color: '#ff4444' },
                    { name: 'Satellites (CelesTrak)', count: counts.satellites, status: 'Active', color: '#44aaff' },
                    { name: 'Ships (AIS)', count: counts.ships, status: 'Active', color: '#44ffaa' },
                    { name: 'Earthquakes (USGS)', count: counts.quakes, status: 'Active', color: '#ff8844' },
                    { name: 'Imported Data', count: counts.imported, status: 'Active', color: '#aa88ff' },
                  ].map(row => (
                    <tr key={row.name} style={{ borderBottom: '1px solid #0a1628' }}>
                      <td style={tdStyle}>
                        <span style={{ color: row.color, marginRight: '8px' }}>●</span>
                        {row.name}
                      </td>
                      <td style={tdStyle}>{row.count}</td>
                      <td style={tdStyle}>
                        <span style={{ color: '#44ff88', fontSize: '0.8rem' }}>{row.status}</span>
                      </td>
                      <td style={{ ...tdStyle, color: '#667788', fontSize: '0.8rem' }}>
                        {lastUpdated.toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div>
            <h3 style={{ margin: '0 0 15px', color: branding.primaryColor, fontSize: '1rem' }}>
              Export & Reports
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
              {[
                { title: 'Operational Report (HTML)', desc: 'Full report with entity breakdown, alerts, and system status', action: handleExportReport, icon: '📄' },
                { title: 'Entity Data (CSV)', desc: 'Export all entity counts as a CSV file', action: handleExportCSV, icon: '📊' },
                { title: 'Alerts Log', desc: 'Download all geofence alerts as CSV', action: () => {
                  const headers = ['Timestamp', 'Geofence', 'Entity', 'Type', 'Status'];
                  const rows = alerts.map(a => [
                    new Date(a.timestamp).toISOString(),
                    a.geofenceName,
                    a.entityLabel,
                    a.type,
                    a.acknowledged ? 'Acknowledged' : 'Active',
                  ]);
                  exportToCSV(headers, rows, `omni-alerts-${Date.now()}.csv`);
                }, icon: '⚠️' },
              ].map(card => (
                <button key={card.title} onClick={card.action} style={{
                  background: '#0d1f3c',
                  border: '1px solid #1a2a4a',
                  borderRadius: '10px',
                  padding: '20px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s',
                }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = branding.primaryColor)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = '#1a2a4a')}
                >
                  <div style={{ fontSize: '2rem', marginBottom: '10px' }}>{card.icon}</div>
                  <div style={{ fontWeight: 600, color: '#e0e8f0', marginBottom: '5px' }}>{card.title}</div>
                  <div style={{ fontSize: '0.8rem', color: '#8899aa' }}>{card.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: '0.8rem',
  color: '#8899aa',
  fontWeight: 600,
  textTransform: 'uppercase',
};

const tdStyle: React.CSSProperties = {
  padding: '12px 16px',
  fontSize: '0.9rem',
};

const actionBtnStyle = (color: string): React.CSSProperties => ({
  background: `${color}11`,
  border: `1px solid ${color}44`,
  color,
  borderRadius: '8px',
  padding: '10px 18px',
  cursor: 'pointer',
  fontSize: '0.85rem',
  fontWeight: 500,
  transition: 'all 0.2s',
});
