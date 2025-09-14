import React from 'react'
import { AlertData } from '../types/dashboard'

interface AlertsSectionProps {
  data: AlertData | null
}

export function AlertsSection({ data }: AlertsSectionProps) {
  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const activeAlerts = data.systemAlerts?.filter(alert => alert.status === 'active') || []
  const pendingTasks = data.pendingTasks?.filter(task => task.status === 'pending') || []
  const upcomingMaintenance = data.maintenanceSchedule?.filter(maintenance => maintenance.status === 'upcoming') || []

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <span className="text-red-500 mr-3">🚨</span>
          アラート・通知
        </h2>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              {activeAlerts.length}件のアクティブアラート
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
            <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              {pendingTasks.length}件の未処理タスク
            </span>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* システムアラート */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 hover:shadow-2xl transition-all duration-300">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-red-500 mr-2">🚨</span>
            システムアラート
          </h3>
          <div className="space-y-3">
            {activeAlerts.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">アラートはありません</p>
              </div>
            ) : (
              activeAlerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border-l-4 ${
                    alert.severity === 'critical' ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
                    alert.severity === 'high' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' :
                    alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                    'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {alert.title}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                        {alert.message}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      alert.severity === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                      alert.severity === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                      alert.severity === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 未処理タスク */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 hover:shadow-2xl transition-all duration-300">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-orange-500 mr-2">📋</span>
            未処理タスク
          </h3>
          <div className="space-y-3">
            {pendingTasks.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">タスクはありません</p>
              </div>
            ) : (
              pendingTasks.slice(0, 3).map((task) => (
                <div
                  key={task.id}
                  className={`p-3 rounded-lg border-l-4 ${
                    task.priority === 'critical' ? 'border-red-500 bg-red-50 dark:bg-red-900/20' :
                    task.priority === 'high' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' :
                    task.priority === 'medium' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20' :
                    'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {task.title}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                        {task.description}
                      </p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                        担当: {task.assignee}
                      </p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      task.priority === 'critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                      task.priority === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400' :
                      task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' :
                      'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
                    }`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* メンテナンス予定 */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 hover:shadow-2xl transition-all duration-300">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-blue-500 mr-2">🔧</span>
            メンテナンス予定
          </h3>
          <div className="space-y-3">
            {upcomingMaintenance.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">予定はありません</p>
              </div>
            ) : (
              upcomingMaintenance.slice(0, 2).map((maintenance) => (
                <div
                  key={maintenance.id}
                  className="p-3 rounded-lg border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {maintenance.title}
                      </p>
                      <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
                        {maintenance.description}
                      </p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                        予定: {new Date(maintenance.scheduledDate).toLocaleDateString('ja-JP')}
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                      {maintenance.type}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
