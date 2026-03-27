/**
 * K-Means style spatial clustering for waste requests
 * Groups requests within CLUSTER_RADIUS meters together
 */

const CLUSTER_RADIUS_METERS = 1000; // 1km radius

/**
 * Calculate distance between two [lng, lat] points using Haversine formula
 * Returns distance in meters
 */
function haversineDistance(coord1, coord2) {
  const R = 6371000; // Earth's radius in meters
  const lat1 = coord1[1] * Math.PI / 180;
  const lat2 = coord2[1] * Math.PI / 180;
  const deltaLat = (coord2[1] - coord1[1]) * Math.PI / 180;
  const deltaLng = (coord2[0] - coord1[0]) * Math.PI / 180;

  const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) *
    Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculate centroid of a set of coordinates
 */
function calculateCentroid(coordinates) {
  const avgLng = coordinates.reduce((sum, c) => sum + c[0], 0) / coordinates.length;
  const avgLat = coordinates.reduce((sum, c) => sum + c[1], 0) / coordinates.length;
  return [avgLng, avgLat];
}

/**
 * Nearest Neighbor TSP heuristic for route optimization
 * Returns ordered array of request indices
 */
function optimizeRoute(points) {
  if (points.length <= 1) return points.map((_, i) => i);

  const visited = new Set();
  const route = [];
  let current = 0; // start from first point

  route.push(current);
  visited.add(current);

  while (visited.size < points.length) {
    let nearest = -1;
    let minDist = Infinity;

    for (let i = 0; i < points.length; i++) {
      if (!visited.has(i)) {
        const dist = haversineDistance(points[current].coordinates, points[i].coordinates);
        if (dist < minDist) {
          minDist = dist;
          nearest = i;
        }
      }
    }

    if (nearest !== -1) {
      route.push(nearest);
      visited.add(nearest);
      current = nearest;
    }
  }

  return route;
}

/**
 * Calculate total route distance and time
 */
function calculateRouteMetrics(orderedPoints) {
  let totalDistance = 0;

  for (let i = 0; i < orderedPoints.length - 1; i++) {
    totalDistance += haversineDistance(
      orderedPoints[i].coordinates,
      orderedPoints[i + 1].coordinates
    );
  }

  const distanceKm = totalDistance / 1000;
  const avgSpeedKmh = 25; // urban driving speed
  const timeMinutes = Math.ceil((distanceKm / avgSpeedKmh) * 60) + (orderedPoints.length * 5); // 5min per stop
  const costPerKm = 15; // ₹15 per km (fuel + driver)
  const estimatedCost = Math.ceil(distanceKm * costPerKm) + (orderedPoints.length * 20); // ₹20 per stop

  return { totalDistance: distanceKm, estimatedTime: timeMinutes, estimatedCost };
}

/**
 * Main clustering function
 * @param {Array} requests - Array of WasteRequest documents with location.coordinates
 * @returns {Array} clusters - Array of cluster objects
 */
function clusterRequests(requests) {
  if (!requests || requests.length === 0) return [];

  const clusters = [];
  const assigned = new Set();

  for (let i = 0; i < requests.length; i++) {
    if (assigned.has(i)) continue;

    const cluster = {
      requests: [requests[i]],
      indices: [i]
    };
    assigned.add(i);

    // Find all requests within radius
    for (let j = i + 1; j < requests.length; j++) {
      if (assigned.has(j)) continue;

      const dist = haversineDistance(
        requests[i].location.coordinates,
        requests[j].location.coordinates
      );

      if (dist <= CLUSTER_RADIUS_METERS) {
        cluster.requests.push(requests[j]);
        cluster.indices.push(j);
        assigned.add(j);
      }
    }

    clusters.push(cluster);
  }

  // Build cluster objects with optimized routes
  return clusters.map((cluster, idx) => {
    const coords = cluster.requests.map(r => ({
      coordinates: r.location.coordinates,
      address: r.location.address,
      requestId: r._id
    }));

    const centroid = calculateCentroid(coords.map(c => c.coordinates));
    const routeOrder = optimizeRoute(coords);
    const orderedWaypoints = routeOrder.map(i => coords[i]);
    const metrics = calculateRouteMetrics(orderedWaypoints);

    // Determine area name from most common society
    const societies = cluster.requests.map(r => r.location.society).filter(Boolean);
    const areaName = societies.length > 0 ? societies[0] : `Zone ${idx + 1}`;

    return {
      name: `Cluster ${idx + 1} - ${areaName}`,
      centerPoint: { type: 'Point', coordinates: centroid },
      requests: cluster.requests.map(r => r._id),
      area: areaName,
      radius: CLUSTER_RADIUS_METERS,
      optimizedRoute: {
        waypoints: orderedWaypoints,
        ...metrics
      }
    };
  });
}

module.exports = { clusterRequests, haversineDistance, CLUSTER_RADIUS_METERS };
