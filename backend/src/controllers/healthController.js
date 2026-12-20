export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'Uniform Store Management API (Starter)',
    phase: 'Phase 1 — Frontend Complete, Backend Starter Ready',
    timestamp: new Date().toISOString(),
  });
}
