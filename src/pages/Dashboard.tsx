
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Thermometer, Droplets, Wifi, AlertTriangle, Satellite } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useSensorData } from '@/hooks/useSensorData';
import GPSMap from '@/components/GPSMap';

const Dashboard = () => {
  const { sensorData, gpsData, greenhouseData, getSoilMoisture, isNodeOnline, getStats, isLoading, error } = useSensorData();
  const stats = getStats();

  // Prepare greenhouse climate data for chart
  const climateData = greenhouseData ? [
    {
      time: new Date(greenhouseData.timestamp * 1000).toLocaleTimeString(),
      temperature: greenhouseData.temperature,
      humidity: greenhouseData.humidity
    }
  ] : [];

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Alert className="border-red-500 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-700">
            Failed to connect to sensor API: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Dashboard Header */}
      <div className="bg-gradient-to-r from-farm-dark-green to-farm-forest-green p-6 rounded-lg text-white">
        <h2 className="text-3xl font-bold mb-2">Smart Farm Overview</h2>
        <p className="text-green-100">Real-time monitoring of 4 moisture nodes, 2 GPS trackers, and greenhouse climate</p>
        {isLoading && <p className="text-green-200 text-sm">Loading sensor data...</p>}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="border-farm-medium-green/20 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Moisture Nodes</CardTitle>
            <Wifi className="h-4 w-4 text-farm-medium-green" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-farm-dark-green">{stats.totalMoistureNodes}</div>
            <p className="text-xs text-green-600">Soil sensors active</p>
          </CardContent>
        </Card>

        <Card className="border-farm-medium-green/20 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">GPS Trackers</CardTitle>
            <Satellite className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-farm-dark-green">{stats.gpsNodesOnline}/2</div>
            <p className="text-xs text-green-600">Online trackers</p>
          </CardContent>
        </Card>

        <Card className="border-farm-medium-green/20 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Avg. Soil Moisture</CardTitle>
            <Droplets className="h-4 w-4 text-farm-medium-green" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-farm-dark-green">{stats.avgSoilMoisture}%</div>
            <p className="text-xs text-green-600">All sensors</p>
          </CardContent>
        </Card>

        <Card className="border-farm-medium-green/20 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">🌡️ Temperature</CardTitle>
            <Thermometer className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-farm-dark-green">{Math.round(stats.greenhouseTemperature)}°C</div>
            <p className="text-xs text-green-600">Greenhouse</p>
          </CardContent>
        </Card>

        <Card className="border-farm-medium-green/20 hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">💧 Humidity</CardTitle>
            <Droplets className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-farm-dark-green">{Math.round(stats.greenhouseHumidity)}%</div>
            <p className="text-xs text-green-600">Greenhouse</p>
          </CardContent>
        </Card>
      </div>

      {/* Moisture Nodes Summary */}
      <Card className="border-farm-medium-green/20">
        <CardHeader>
          <CardTitle className="text-farm-dark-green">Soil Moisture Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(nodeId => {
              const online = isNodeOnline(nodeId);
              const sensor1 = getSoilMoisture(nodeId, 1);
              const sensor2 = getSoilMoisture(nodeId, 2);

              return (
                <div key={nodeId} className={`p-4 rounded-lg border ${online ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-farm-dark-green">Node {nodeId}</span>
                    <span className={`text-xs px-2 py-1 rounded ${online ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                      {online ? '🟢 Online' : '🔴 Offline'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Sensor 1:</span>
                      <span className="font-medium">{Math.round(sensor1)}%</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Sensor 2:</span>
                      <span className="font-medium">{Math.round(sensor2)}%</span>
                    </div>
                  </div>
                  {(sensor1 < 30 || sensor2 < 30) && (
                    <div className="mt-2 text-xs text-red-600 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Low moisture detected
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* GPS Map - Now positioned after soil moisture overview */}
      <GPSMap gpsData={gpsData} isNodeOnline={isNodeOnline} />

      {/* Greenhouse Climate Chart */}
      <Card className="border-farm-medium-green/20">
        <CardHeader>
          <CardTitle className="text-farm-dark-green">Greenhouse Climate Trends</CardTitle>
        </CardHeader>
        <CardContent>
          {climateData.length > 0 && greenhouseData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center p-6 bg-red-50 rounded-lg">
                <Thermometer className="w-12 h-12 mx-auto mb-2 text-red-500" />
                <div className="text-3xl font-bold text-red-600">{Math.round(greenhouseData.temperature)}°C</div>
                <div className="text-sm text-gray-600">Current Temperature</div>
              </div>
              <div className="text-center p-6 bg-blue-50 rounded-lg">
                <div className="text-4xl mb-2">💧</div>
                <div className="text-3xl font-bold text-blue-600">{Math.round(greenhouseData.humidity)}%</div>
                <div className="text-sm text-gray-600">Current Humidity</div>
              </div>
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-500">
              {isLoading ? 'Loading climate data...' : 'No greenhouse climate data available'}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;