import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import { auditLogger } from '@/packages/shared/audit'

export async function GET(request: NextRequest) {
  try {
    // 認証チェック（開発環境ではスキップ）
    if (process.env.NODE_ENV !== 'development') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      // スーパー管理者権限チェック
      const checkAdminResponse = await fetch(`${request.nextUrl.origin}/api/admin/check-admin`, {
        headers: { 'Authorization': authHeader }
      })
      
      if (!checkAdminResponse.ok) {
        return NextResponse.json({ error: 'アクセス権限がありません' }, { status: 403 })
      }

      const adminData = await checkAdminResponse.json()
      if (adminData.role !== 'super-admin') {
        return NextResponse.json({ error: 'スーパー管理者権限が必要です' }, { status: 403 })
      }
    }

    // システム情報を取得
    const systemInfo = await getSystemInfo()
    
    return NextResponse.json({
      success: true,
      data: systemInfo
    })
  } catch (error) {
    console.error('Terminal info error:', error)
    return NextResponse.json(
      { error: 'システム情報の取得に失敗しました' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // 認証チェック（開発環境ではスキップ）
    if (process.env.NODE_ENV !== 'development') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      // スーパー管理者権限チェック
      const checkAdminResponse = await fetch(`${request.nextUrl.origin}/api/admin/check-admin`, {
        headers: { 'Authorization': authHeader }
      })
      
      if (!checkAdminResponse.ok) {
        return NextResponse.json({ error: 'アクセス権限がありません' }, { status: 403 })
      }

      const adminData = await checkAdminResponse.json()
      if (adminData.role !== 'super-admin') {
        return NextResponse.json({ error: 'スーパー管理者権限が必要です' }, { status: 403 })
      }
    }

    const { command, type } = await request.json()

    if (!command) {
      return NextResponse.json({ error: 'コマンドが指定されていません' }, { status: 400 })
    }

    // 許可されたコマンドのみ実行
    const allowedCommands = [
      'ps', 'top', 'htop', 'df', 'free', 'uptime', 'who', 'w',
      'netstat', 'ss', 'lsof', 'iostat', 'vmstat', 'sar'
    ]

    const commandName = command.split(' ')[0]
    if (!allowedCommands.includes(commandName)) {
      return NextResponse.json({ error: '許可されていないコマンドです' }, { status: 403 })
    }

    const result = await executeCommand(command)
    
    // 監査ログに記録
    await auditLogger.log({
      action: 'terminal_command_executed',
      details: { command, type },
      source: 'admin',
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      data: result
    })
  } catch (error) {
    console.error('Command execution error:', error)
    return NextResponse.json(
      { error: 'コマンドの実行に失敗しました' },
      { status: 500 }
    )
  }
}

async function getSystemInfo() {
  const commands = [
    { name: 'uptime', cmd: 'uptime' },
    { name: 'memory', cmd: 'free -h' },
    { name: 'disk', cmd: 'df -h' },
    { name: 'processes', cmd: 'ps aux --sort=-%cpu | head -10' },
    { name: 'network', cmd: 'netstat -tuln' },
    { name: 'load', cmd: 'cat /proc/loadavg' }
  ]

  const results: { [key: string]: any } = {}

  for (const { name, cmd } of commands) {
    try {
      const result = await executeCommand(cmd)
      results[name] = {
        command: cmd,
        output: result.output,
        success: result.success,
        timestamp: new Date().toISOString()
      }
    } catch (error) {
      results[name] = {
        command: cmd,
        output: `Error: ${error}`,
        success: false,
        timestamp: new Date().toISOString()
      }
    }
  }

  return results
}

function executeCommand(command: string): Promise<{ output: string; success: boolean }> {
  return new Promise((resolve) => {
    const child = spawn('sh', ['-c', command], {
      stdio: ['pipe', 'pipe', 'pipe']
    })

    let output = ''
    let errorOutput = ''

    child.stdout.on('data', (data) => {
      output += data.toString()
    })

    child.stderr.on('data', (data) => {
      errorOutput += data.toString()
    })

    child.on('close', (code) => {
      resolve({
        output: output || errorOutput,
        success: code === 0
      })
    })

    child.on('error', (error) => {
      resolve({
        output: `Error: ${error.message}`,
        success: false
      })
    })

    // タイムアウト設定（10秒）
    setTimeout(() => {
      child.kill()
      resolve({
        output: 'Command timed out',
        success: false
      })
    }, 10000)
  })
}
