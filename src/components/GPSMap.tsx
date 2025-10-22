
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Satellite, Clock } from "lucide-react";
import { GPSData } from '@/hooks/useSensorData';

interface GPSMapProps {
  gpsData: GPSData[];
  isNodeOnline: (nodeId: number) => boolean;
}

const GPSMap = ({ gpsData, isNodeOnline }: GPSMapProps) => {
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return {
      time: date.toLocaleTimeString(),
      date: date.toLocaleDateString()
    };
  };

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  };

  return (
    <Card className="border-farm-medium-green/20">
      <CardHeader>
        <CardTitle className="text-xl text-farm-dark-green flex items-center gap-2">
          <Satellite className="w-5 h-5" />
          Live Location Map
        </CardTitle>
      </CardHeader>
      <CardContent>
        {gpsData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MapPin className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p>No GPS data available</p>
          </div>
        ) : (
          <>
            {/* GPS Coordinates Display */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              {gpsData.map(gps => {
                const online = isNodeOnline(gps.node_id);
                const { time, date } = formatTimestamp(gps.timestamp);
                
                return (
                  <div 
                    key={gps.node_id} 
                    className={`p-4 rounded-lg border-2 ${
                      online ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <MapPin className={`w-4 h-4 ${online ? 'text-green-600' : 'text-red-600'}`} />
                        <span className="font-semibold text-farm-dark-green">
                          GPS Node {gps.node_id}
                        </span>
                      </div>
                      <Badge className={online ? 'bg-green-500' : 'bg-red-500'}>
                        {online ? '🟢 Online' : '🔴 Offline'}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="text-sm">
                        <span className="text-gray-600">Coordinates:</span>
                        <br />
                        <span className="font-mono text-farm-dark-green">
                          {formatCoordinates(gps.latitude, gps.longitude)}
                        </span>
                      </div>
                      
                      {gps.altitude && (
                        <div className="text-sm">
                          <span className="text-gray-600">Altitude:</span>
                          <span className="ml-2 font-medium">{gps.altitude.toFixed(1)}m</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock className="w-3 h-3" />
                        <span>{time} - {date}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Simple Map Visualization */}
            <div className="bg-gray-100 rounded-lg p-4 min-h-[200px] relative overflow-hidden">
              <div className="text-center text-gray-500 mb-4">
                <h4 className="font-medium">GPS Coordinates Plot</h4>
                <p className="text-xs">Relative positions based on coordinates</p>
              </div>
              
              {gpsData.map(gps => {
                const online = isNodeOnline(gps.node_id);
                // Simple relative positioning (you can enhance this with a proper map library)
                const x = ((gps.longitude + 180) / 360) * 100;
                const y = ((90 - gps.latitude) / 180) * 100;
                
                return (
                  <div
                    key={gps.node_id}
                    className={`absolute w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      online ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                    }`}
                    style={{
                      left: `${Math.max(0, Math.min(95, x))}%`,
                      top: `${Math.max(0, Math.min(85, y))}%`
                    }}
                    title={`Node ${gps.node_id}: ${formatCoordinates(gps.latitude, gps.longitude)}`}
                  >
                    {gps.node_id}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default GPSMap;
