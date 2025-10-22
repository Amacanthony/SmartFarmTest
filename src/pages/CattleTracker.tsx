
import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation, Clock, Settings, Save, X } from "lucide-react";
import { useSensorData } from '@/hooks/useSensorData';

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudlare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface CattleData {
  id: number;
  name: string;
  lat: number;
  lng: number;
  status: 'grazing' | 'resting' | 'moving';
  lastUpdate: string;
  health: 'good' | 'fair' | 'alert';
  isGPSTracked?: boolean;
  nodeId?: number;
}

const CattleTracker = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geofenceRef = useRef<L.Polygon | null>(null);
  const [isEditingGeofence, setIsEditingGeofence] = useState(false);
  const [selectedCattleId, setSelectedCattleId] = useState<number | null>(null);
  const [cattleBorderStyles, setCattleBorderStyles] = useState<Record<number, string>>({});
  const [geofenceBounds, setGeofenceBounds] = useState([
    [8.9760, 7.3750],
    [8.9760, 7.3775],
    [8.9740, 7.3775],
    [8.9740, 7.3750]
  ]);

  const { gpsData, isNodeOnline } = useSensorData();

  // Create cattle data combining mock data with real GPS data
  const createCattleData = (): CattleData[] => {
    const mockCattle: CattleData[] = [
      { id: 1, name: "Bessie", lat: 8.97507, lng: 7.37631, status: "grazing", lastUpdate: "2 min ago", health: "good" },
      { id: 2, name: "Daisy", lat: 8.97480, lng: 7.37600, status: "resting", lastUpdate: "5 min ago", health: "good" },
      { id: 3, name: "Moobert", lat: 8.97470, lng: 7.37580, status: "moving", lastUpdate: "1 min ago", health: "fair" },
    ];

    // Add GPS tracked cattle from sensor data
    const gpsTrackedCattle: CattleData[] = gpsData.map((gps) => ({
      id: 100 + gps.node_id,
      name: `GPS Tracker ${gps.node_id}`,
      lat: gps.latitude,
      lng: gps.longitude,
      status: isNodeOnline(gps.node_id) ? 'moving' : 'resting' as 'moving' | 'resting',
      lastUpdate: new Date(gps.timestamp * 1000).toLocaleString(),
      health: isNodeOnline(gps.node_id) ? 'good' : 'alert' as 'good' | 'alert',
      isGPSTracked: true,
      nodeId: gps.node_id
    }));

    return [...mockCattle, ...gpsTrackedCattle];
  };

  const cattleData = createCattleData();

  const handleCattleClick = (cattleId: number) => {
    setSelectedCattleId(selectedCattleId === cattleId ? null : cattleId);
  };

  const adjustCattleBorder = (cattleId: number, borderStyle: string) => {
    setCattleBorderStyles(prev => ({
      ...prev,
      [cattleId]: borderStyle
    }));
  };

  const getBorderStyle = (cattleId: number) => {
    return cattleBorderStyles[cattleId] || 'border-gray-200';
  };

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map
    const map = L.map(mapRef.current).setView([8.97507, 7.37631], 16);
    mapInstanceRef.current = map;

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Create custom icons for different statuses
    const createIcon = (status: string, isGPS = false) => {
      const color = status === 'grazing' ? '#22c55e' : status === 'moving' ? '#f59e0b' : '#ef4444';
      const iconHtml = isGPS 
        ? `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 10px;">📡</div>`
        : `<div style="background-color: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`;
      
      return L.divIcon({
        className: 'custom-div-icon',
        html: iconHtml,
        iconSize: isGPS ? [24, 24] : [20, 20],
        iconAnchor: isGPS ? [12, 12] : [10, 10]
      });
    };

    // Add cattle markers
    cattleData.forEach(cattle => {
      const marker = L.marker([cattle.lat, cattle.lng], {
        icon: createIcon(cattle.status, cattle.isGPSTracked)
      }).addTo(map);

      const popupContent = `
        <div class="p-2">
          <h3 class="font-bold text-lg">${cattle.name}</h3>
          <p class="text-sm text-gray-600">Status: ${cattle.status}</p>
          <p class="text-sm text-gray-600">Health: ${cattle.health}</p>
          <p class="text-sm text-gray-600">Last seen: ${cattle.lastUpdate}</p>
          ${cattle.isGPSTracked ? `<p class="text-sm text-blue-600">📡 GPS Node ${cattle.nodeId}</p>` : ''}
        </div>
      `;
      marker.bindPopup(popupContent);
    });

    // Add initial geofence
    createGeofence(map);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [cattleData.length]);

  const createGeofence = (map: L.Map) => {
    if (geofenceRef.current) {
      map.removeLayer(geofenceRef.current);
    }

    const polygon = L.polygon(geofenceBounds as L.LatLngExpression[], {
      color: '#1E7E34',
      fillColor: '#E8F5E8',
      fillOpacity: 0.3,
      weight: 2
    }).addTo(map);

    polygon.bindPopup('Farm Geofence Boundary');
    geofenceRef.current = polygon;
  };

  const toggleGeofenceEdit = () => {
    if (!mapInstanceRef.current || !geofenceRef.current) return;

    if (isEditingGeofence) {
      // Save changes - for now just disable editing mode
      setIsEditingGeofence(false);
    } else {
      // Enable editing mode
      setIsEditingGeofence(true);
    }
  };

  const cancelGeofenceEdit = () => {
    if (!mapInstanceRef.current) return;
    
    setIsEditingGeofence(false);
    createGeofence(mapInstanceRef.current);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'grazing': return 'bg-green-100 text-green-800 border-green-200';
      case 'moving': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'resting': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'good': return 'bg-green-500';
      case 'fair': return 'bg-yellow-500';
      case 'alert': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  // Calculate summary stats
  const totalCattle = cattleData.length;
  const grazingCount = cattleData.filter(c => c.status === 'grazing').length;
  const restingCount = cattleData.filter(c => c.status === 'resting').length;
  const movingCount = cattleData.filter(c => c.status === 'moving').length;
  const alertCount = cattleData.filter(c => c.health === 'alert').length;
  const gpsTrackedCount = cattleData.filter(c => c.isGPSTracked).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-farm-dark-green to-farm-forest-green p-6 rounded-lg text-white">
        <h2 className="text-3xl font-bold mb-2">Cattle Tracking</h2>
        <p className="text-green-100">Real-time location monitoring of {totalCattle} cattle ({gpsTrackedCount} GPS tracked)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="lg:col-span-2">
          <Card className="border-farm-medium-green/20 h-[600px]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-farm-dark-green flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Live Location Map
                </CardTitle>
                <div className="flex gap-2">
                  {isEditingGeofence ? (
                    <>
                      <Button size="sm" onClick={toggleGeofenceEdit} className="bg-green-600 hover:bg-green-700">
                        <Save className="w-4 h-4 mr-1" />
                        Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={cancelGeofenceEdit}>
                        <X className="w-4 h-4 mr-1" />
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" onClick={toggleGeofenceEdit}>
                      <Settings className="w-4 h-4 mr-1" />
                      Edit Geofence
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div ref={mapRef} className="w-full h-[520px] rounded-b-lg"></div>
            </CardContent>
          </Card>
        </div>

        {/* Cattle List */}
        <div className="space-y-4">
          <Card className="border-farm-medium-green/20">
            <CardHeader>
              <CardTitle className="text-farm-dark-green">Cattle Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cattleData.map(cattle => (
                <div 
                  key={cattle.id} 
                  className={`p-4 border rounded-lg space-y-2 cursor-pointer transition-all hover:shadow-md ${getBorderStyle(cattle.id)} ${selectedCattleId === cattle.id ? 'ring-2 ring-blue-500' : ''}`}
                  onClick={() => handleCattleClick(cattle.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-farm-dark-green">{cattle.name}</h3>
                      {cattle.isGPSTracked && <span className="text-blue-500">📡</span>}
                    </div>
                    <div className={`w-3 h-3 rounded-full ${getHealthColor(cattle.health)}`}></div>
                  </div>
                  
                  <Badge className={getStatusColor(cattle.status)}>
                    {cattle.status}
                  </Badge>
                  
                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center gap-1">
                      <Navigation className="w-3 h-3" />
                      <span>{cattle.lat.toFixed(4)}, {cattle.lng.toFixed(4)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{cattle.lastUpdate}</span>
                    </div>
                    {cattle.isGPSTracked && (
                      <div className="text-blue-600 text-xs">
                        GPS Node {cattle.nodeId} - {isNodeOnline(cattle.nodeId!) ? '🟢 Online' : '🔴 Offline'}
                      </div>
                    )}
                  </div>

                  {/* Border Adjustment Controls */}
                  {selectedCattleId === cattle.id && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="text-xs text-gray-500 mb-2">Adjust Border:</div>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          className="px-2 py-1 text-xs bg-gray-200 hover:bg-gray-300 rounded border-2 border-gray-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustCattleBorder(cattle.id, 'border-gray-200');
                          }}
                        >
                          Default
                        </button>
                        <button
                          className="px-2 py-1 text-xs bg-red-100 hover:bg-red-200 rounded border-2 border-red-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustCattleBorder(cattle.id, 'border-red-400');
                          }}
                        >
                          Red
                        </button>
                        <button
                          className="px-2 py-1 text-xs bg-green-100 hover:bg-green-200 rounded border-2 border-green-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustCattleBorder(cattle.id, 'border-green-400');
                          }}
                        >
                          Green
                        </button>
                        <button
                          className="px-2 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded border-2 border-blue-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustCattleBorder(cattle.id, 'border-blue-400');
                          }}
                        >
                          Blue
                        </button>
                        <button
                          className="px-2 py-1 text-xs bg-yellow-100 hover:bg-yellow-200 rounded border-2 border-yellow-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            adjustCattleBorder(cattle.id, 'border-yellow-400');
                          }}
                        >
                          Yellow
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Summary Stats */}
          <Card className="border-farm-medium-green/20">
            <CardHeader>
              <CardTitle className="text-farm-dark-green">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Cattle:</span>
                <span className="font-bold text-farm-dark-green">{totalCattle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">GPS Tracked:</span>
                <span className="font-bold text-blue-600">{gpsTrackedCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Grazing:</span>
                <span className="font-bold text-green-600">{grazingCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Resting:</span>
                <span className="font-bold text-blue-600">{restingCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Moving:</span>
                <span className="font-bold text-yellow-600">{movingCount}</span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between">
                <span className="text-gray-600">Health Alerts:</span>
                <span className="font-bold text-red-600">{alertCount}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CattleTracker;
