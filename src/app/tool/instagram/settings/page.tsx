'use client'

import React, { useState } from 'react'
import ToolLayout from '../../components/ToolLayout'

export default function InstagramSettingsPage() {
  // 設定状態管理
  const [settings, setSettings] = useState({
    // アカウント設定
    accountName: 'signal.instagram',
    displayName: 'Signal. ｜ SNS戦略で売上UP！',
    bio: 'Instagramでのブランド戦略・運用をサポートします。コーヒー豆ギフト専門店。',
    website: 'https://signal.example.com',
    
    // 通知設定
    emailNotifications: true,
    pushNotifications: true,
    weeklyReports: true,
    aiSuggestions: true,
    
    // プライバシー設定
    profilePublic: true,
    showAnalytics: true,
    allowMessages: true,
    
    // 分析設定
    autoAnalysis: true,
    analysisFrequency: 'weekly',
    saveHistory: true,
    
    // カスタマイズ設定
    theme: 'light',
    language: 'ja',
    timezone: 'Asia/Tokyo'
  })

  // 設定変更ハンドラー
  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }))
  }

  // 設定保存
  const handleSaveSettings = () => {
    console.log('設定を保存:', settings)
    // TODO: API呼び出し
    alert('設定を保存しました！')
  }

  // 設定リセット
  const handleResetSettings = () => {
    if (confirm('設定をデフォルトに戻しますか？')) {
      // TODO: デフォルト値にリセット
      alert('設定をリセットしました')
    }
  }

  return (
    
      <ToolLayout 
        title="Instagram 設定" 
        subtitle="アカウント設定などを管理できます。"
      >
      

      <main className="settings-page space-y-8">
        
        {/* 設定セクション */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* 左カラム */}
          <div className="space-y-6">
            
            {/* アカウント設定 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                📱 アカウント設定
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">アカウント名</label>
                  <input
                    type="text"
                    value={settings.accountName}
                    onChange={(e) => handleSettingChange('accountName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">表示名</label>
                  <input
                    type="text"
                    value={settings.displayName}
                    onChange={(e) => handleSettingChange('displayName', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">自己紹介</label>
                  <textarea
                    value={settings.bio}
                    onChange={(e) => handleSettingChange('bio', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">ウェブサイト</label>
                  <input
                    type="url"
                    value={settings.website}
                    onChange={(e) => handleSettingChange('website', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* 通知設定 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                �� 通知設定
              </h3>
              
              <div className="space-y-3">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.emailNotifications}
                    onChange={(e) => handleSettingChange('emailNotifications', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">メール通知</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.pushNotifications}
                    onChange={(e) => handleSettingChange('pushNotifications', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">プッシュ通知</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.weeklyReports}
                    onChange={(e) => handleSettingChange('weeklyReports', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">週次レポート</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.aiSuggestions}
                    onChange={(e) => handleSettingChange('aiSuggestions', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">AI提案通知</span>
                </label>
              </div>
            </div>

            {/* プライバシー設定 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                🔒 プライバシー設定
              </h3>
              
              <div className="space-y-3">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.profilePublic}
                    onChange={(e) => handleSettingChange('profilePublic', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">プロフィールを公開</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.showAnalytics}
                    onChange={(e) => handleSettingChange('showAnalytics', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">分析データを表示</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.allowMessages}
                    onChange={(e) => handleSettingChange('allowMessages', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">メッセージ受信を許可</span>
                </label>
              </div>
            </div>
          </div>

          {/* 右カラム */}
          <div className="space-y-6">
            
            {/* 分析設定 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                �� 分析設定
              </h3>
              
              <div className="space-y-4">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.autoAnalysis}
                    onChange={(e) => handleSettingChange('autoAnalysis', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">自動分析を有効にする</span>
                </label>
                
                <div>
                  <label className="block text-sm font-medium mb-1">分析頻度</label>
                  <select
                    value={settings.analysisFrequency}
                    onChange={(e) => handleSettingChange('analysisFrequency', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  >
                    <option value="daily">毎日</option>
                    <option value="weekly">毎週</option>
                    <option value="monthly">毎月</option>
                  </select>
                </div>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={settings.saveHistory}
                    onChange={(e) => handleSettingChange('saveHistory', e.target.checked)}
                    className="text-[#ff8a15] focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm">分析履歴を保存</span>
                </label>
              </div>
            </div>

            {/* カスタマイズ設定 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                🎨 カスタマイズ設定
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">テーマ</label>
                  <select
                    value={settings.theme}
                    onChange={(e) => handleSettingChange('theme', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  >
                    <option value="light">ライト</option>
                    <option value="dark">ダーク</option>
                    <option value="auto">自動</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">言語</label>
                  <select
                    value={settings.language}
                    onChange={(e) => handleSettingChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  >
                    <option value="ja">日本語</option>
                    <option value="en">English</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-1">タイムゾーン</label>
                  <select
                    value={settings.timezone}
                    onChange={(e) => handleSettingChange('timezone', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  >
                    <option value="Asia/Tokyo">東京 (UTC+9)</option>
                    <option value="America/New_York">ニューヨーク (UTC-5)</option>
                    <option value="Europe/London">ロンドン (UTC+0)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* データ管理 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">
                💾 データ管理
              </h3>
              
              <div className="space-y-3">
                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md transition-colors">
                  データをエクスポート
                </button>
                
                <button className="w-full bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md transition-colors">
                  データをインポート
                </button>
                
                <button className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors">
                  キャッシュをクリア
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleSaveSettings}
            className="bg-[#ff8a15] hover:bg-orange-600 text-white font-medium py-3 px-8 rounded-md transition-colors"
          >
            設定を保存
          </button>
          
          <button
            onClick={handleResetSettings}
            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium py-3 px-8 rounded-md transition-colors"
          >
            設定をリセット
          </button>
        </div>

        {/* 設定の説明 */}
        <div className="bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800/50 dark:to-blue-900/20 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 p-6 max-w-4xl mx-auto">
          <div className="text-center">
            <div className="w-12 h-12 bg-gradient-to-br from-[#ff8a15] to-orange-600 rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-xl">⚙️</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
              設定について
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              設定を変更した後は、必ず「設定を保存」ボタンをクリックしてください。
              一部の設定は即座に反映され、一部は次回ログイン時に反映されます。
            </p>
          </div>
        </div>
      </main>
    </ToolLayout>
  )
}