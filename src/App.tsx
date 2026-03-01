import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import './App.css'

function App() {
  const [activeTab, setActiveTab] = useState('search') // 'search', 'installed', 'upgrades'
  const [keyword, setKeyword] = useState('')
  const [appList, setAppList] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  // 核心解析器：处理 winget 的文本表格 (兼容搜索、列表、更新的输出)
  const parseWingetOutput = (text: string) => {
    const lines = text
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
    const dashIndex = lines.findIndex(line => line.startsWith('---'))
    if (dashIndex === -1) return []

    return lines
      .slice(dashIndex + 1)
      .map(line => {
        const parts = line.split(/\s{2,}/) // 按 2 个以上空格切割
        return {
          name: parts[0] || '未知',
          id: parts[1] || '',
          version: parts[2] || '',
          availableVersion: parts.length > 4 ? parts[3] : '', // 如果是升级列表，会有可用版本
          source: parts[parts.length - 1] || ''
        }
      })
      .filter(app => app.id && app.id !== '未知' && !app.id.includes('<')) // 过滤无效数据
  }

  // --- 各类动作处理 ---

  const loadData = async (type: string) => {
    setLoading(true)
    setAppList([])
    setStatusMsg(`正在加载数据... (这可能需要几秒钟)`)
    try {
      let rawText = ''
      if (type === 'search') {
        if (!keyword) {
          setLoading(false)
          setStatusMsg('')
          return
        }
        rawText = await invoke('search_software', { query: keyword })
      } else if (type === 'installed') {
        rawText = await invoke('get_installed_software')
      } else if (type === 'upgrades') {
        rawText = await invoke('get_upgradable_software')
      }

      const parsedData = parseWingetOutput(rawText)
      setAppList(parsedData)
      setStatusMsg(`加载完成，共 ${parsedData.length} 项`)
    } catch (error) {
      console.error(error)
      setStatusMsg('操作失败，请重试')
    } finally {
      setLoading(false)
    }
  }

  const handleAction = async (
    action: string,
    appId: string,
    appName: string
  ) => {
    setStatusMsg(`正在后台执行 ${action}: ${appName}...`)
    try {
      if (action === '安装') await invoke('install_software', { id: appId })
      if (action === '卸载') await invoke('uninstall_software', { id: appId })
      if (action === '更新') await invoke('upgrade_software', { id: appId })

      setStatusMsg(`✅ ${appName} ${action}成功！`)
      // 操作成功后刷新当前列表
      if (activeTab !== 'search') loadData(activeTab)
    } catch (error) {
      console.error(error)
      setStatusMsg(`❌ ${appName} ${action}失败`)
    }
  }

  // 监听 Tab 切换，自动加载数据
  useEffect(() => {
    if (activeTab !== 'search') {
      loadData(activeTab)
    } else {
      setAppList([]) // 切回搜索时清空列表
      setStatusMsg('')
    }
  }, [activeTab])

  return (
    <div
      style={{
        padding: '20px',
        fontFamily: 'sans-serif',
        maxWidth: '800px',
        margin: '0 auto'
      }}
    >
      <h2>✨ 极简纯净软件商店</h2>

      {/* Tabs 导航 */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '20px',
          borderBottom: '1px solid #ccc',
          paddingBottom: '10px'
        }}
      >
        {['search', 'installed', 'upgrades'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 16px',
              background: activeTab === tab ? '#0078D4' : 'transparent',
              color: activeTab === tab ? 'white' : '#333',
              border: activeTab === tab ? 'none' : '1px solid #ccc',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {tab === 'search'
              ? '🔍 发现软件'
              : tab === 'installed'
                ? '📦 已安装应用'
                : '🔄 软件更新'}
          </button>
        ))}
      </div>

      {/* 搜索框 (仅在搜索 Tab 显示) */}
      {activeTab === 'search' && (
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <input
            type="text"
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && loadData('search')}
            placeholder="输入软件名进行搜索..."
            style={{
              padding: '8px',
              flex: 1,
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
          <button
            onClick={() => loadData('search')}
            disabled={loading}
            style={{ padding: '8px 16px', cursor: 'pointer' }}
          >
            搜索
          </button>
        </div>
      )}

      {/* 状态提示 */}
      <div
        style={{
          color: loading ? '#0078D4' : '#666',
          marginBottom: '15px',
          fontSize: '14px',
          fontWeight: 'bold'
        }}
      >
        {statusMsg}
      </div>

      {/* 软件列表展示 */}
      <div
        style={{
          display: 'grid',
          gap: '10px',
          maxHeight: '60vh',
          overflowY: 'auto',
          paddingRight: '5px'
        }}
      >
        {appList.map((app, index) => (
          <div
            key={index}
            style={{
              border: '1px solid #eee',
              padding: '15px',
              borderRadius: '8px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
          >
            <div>
              <strong
                style={{
                  fontSize: '16px',
                  display: 'block',
                  marginBottom: '4px'
                }}
              >
                {app.name}
              </strong>
              <span style={{ fontSize: '12px', color: '#888' }}>
                ID: {app.id} <br />
                版本: {app.version}
                {activeTab === 'upgrades' && (
                  <span style={{ color: 'green' }}>
                    {' '}
                    → 新版本: {app.availableVersion}
                  </span>
                )}
              </span>
            </div>

            <button
              onClick={() =>
                handleAction(
                  activeTab === 'search'
                    ? '安装'
                    : activeTab === 'installed'
                      ? '卸载'
                      : '更新',
                  app.id,
                  app.name
                )
              }
              style={{
                background: activeTab === 'installed' ? '#D13438' : '#0078D4',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '4px',
                cursor: 'pointer',
                minWidth: '80px'
              }}
            >
              {activeTab === 'search'
                ? '一键安装'
                : activeTab === 'installed'
                  ? '一键卸载'
                  : '立即更新'}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App
