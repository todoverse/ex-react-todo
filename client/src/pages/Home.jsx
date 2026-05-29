import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layout, Menu, Button, Input, Card, Dropdown, message, Modal, Tag, Empty, Spin } from 'antd'
import { 
  PlusOutlined, SearchOutlined, StarOutlined, StarFilled, 
  DeleteOutlined, ExportOutlined, FileTextOutlined, PictureOutlined,
  UserOutlined, LogoutOutlined, TeamOutlined, SettingOutlined, MenuOutlined
} from '@ant-design/icons'
import axios from 'axios'
import useAuthStore from '../stores/auth'

const { Sider, Content, Header } = Layout

export default function Home() {
  const navigate = useNavigate()
  const { user, isAdmin, logout } = useAuthStore()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [collapsed, setCollapsed] = useState(false)

  const fetchNotes = async () => {
    setLoading(true)
    try {
      const params = {}
      if (search) params.search = search
      if (filter === 'favorite') params.favorite = 'true'
      if (filter === 'archived') params.archived = 'true'
      const { data } = await axios.get('/api/notes', { params })
      setNotes(data.notes)
    } catch (error) {
      message.error('获取笔记失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchNotes() }, [search, filter])

  const toggleFavorite = async (id, e) => {
    e.stopPropagation()
    try {
      const note = notes.find(n => n.id === id)
      await axios.put(`/api/notes/${id}`, { is_favorite: note.is_favorite ? 0 : 1 })
      fetchNotes()
      message.success('已更新')
    } catch (error) {
      message.error('操作失败')
    }
  }

  const deleteNote = async (id, e) => {
    e.stopPropagation()
    Modal.confirm({
      title: '确认删除',
      content: '删除后无法恢复',
      okText: '删除',
      okType: 'danger',
      onOk: async () => {
        await axios.delete(`/api/notes/${id}`)
        fetchNotes()
        message.success('已删除')
      }
    })
  }

  const exportNote = async (id, format, e) => {
    e.stopPropagation()
    try {
      const { data } = await axios.get(`/api/notes/${id}/export/${format}`)
      
      if (format === 'md') {
        const note = notes.find(n => n.id === id)
        downloadFile(note.content, `${note.title}.md`, 'text/markdown')
      } else if (format === 'html') {
        const blob = new Blob([data.html], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${data.title}.html`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === 'pdf') {
        // Generate PDF using browser print
        const printWindow = window.open('', '_blank')
        printWindow.document.write(data.html)
        printWindow.document.close()
        printWindow.onload = () => {
          printWindow.print()
        }
      } else if (format === 'image') {
        // Use html2canvas to capture as image
        const { default: html2canvas } = await import('html2canvas')
        const container = document.createElement('div')
        container.innerHTML = data.html
        container.style.cssText = 'position: absolute; left: -9999px; background: white; padding: 20px;'
        document.body.appendChild(container)
        
        const canvas = await html2canvas(container, { scale: 2 })
        document.body.removeChild(container)
        
        const link = document.createElement('a')
        link.download = `${data.title}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
      }
      
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  const downloadFile = (content, filename, type) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportMenu = (id) => ({
    items: [
      { key: 'md', icon: <FileTextOutlined />, label: '导出为 Markdown', onClick: (e) => exportNote(id, 'md', e) },
      { key: 'pdf', icon: <FileTextOutlined />, label: '导出为 PDF', onClick: (e) => exportNote(id, 'pdf', e) },
      { key: 'image', icon: <PictureOutlined />, label: '导出为图片', onClick: (e) => exportNote(id, 'image', e) },
    ]
  })

  const userMenu = {
    items: [
      ...(isAdmin() ? [{ key: 'users', icon: <TeamOutlined />, label: '用户管理', onClick: () => navigate('/users') }] : []),
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: () => { logout(); navigate('/login') } }
    ]
  }

  const getPreview = (content) => {
    if (!content) return '暂无内容'
    return content.replace(/[#*`\[\]]/g, '').substring(0, 80)
  }

  const formatDate = (date) => {
    if (!date) return ''
    const d = new Date(date)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
    return d.toLocaleDateString('zh-CN')
  }

  return (
    <Layout className="min-h-screen">
      <Sider 
        width={260} 
        theme="light" 
        breakpoint="lg" 
        collapsedWidth={0}
        collapsed={collapsed}
        onCollapse={setCollapsed}
        className="border-r border-gray-200"
      >
        <div className="p-4">
          <div className="flex items-center mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center mr-3">
              <span className="text-xl">📒</span>
            </div>
            <span className="text-xl font-bold">Note App</span>
          </div>

          <Button type="primary" icon={<PlusOutlined />} block size="large" onClick={() => navigate('/note/new')} className="mb-4">
            新建笔记
          </Button>

          <Input 
            prefix={<SearchOutlined />} 
            placeholder="搜索笔记..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="mb-4"
          />

          <Menu 
            mode="inline" 
            selectedKeys={[filter]}
            items={[
              { key: 'all', label: '全部笔记', onClick: () => setFilter('all') },
              { key: 'favorite', icon: <StarOutlined />, label: '收藏', onClick: () => setFilter('favorite') },
              { key: 'archived', label: '已归档', onClick: () => setFilter('archived') },
            ]}
          />
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <Dropdown menu={userMenu} trigger={['click']}>
            <div className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <div className="ml-3 flex-1">
                <div className="font-medium">{user?.username}</div>
                <div className="text-xs text-gray-500">{isAdmin() ? '管理员' : '用户'}</div>
              </div>
              <SettingOutlined className="text-gray-400" />
            </div>
          </Dropdown>
        </div>
      </Sider>

      <Layout>
        <Header className="!bg-white border-b border-gray-200 px-6 flex items-center justify-between">
          <div className="flex items-center">
            <Button type="text" icon={<MenuOutlined />} onClick={() => setCollapsed(!collapsed)} className="mr-4 lg:hidden" />
            <h2 className="text-lg font-semibold m-0">
              {filter === 'all' ? '全部笔记' : filter === 'favorite' ? '收藏' : '已归档'}
            </h2>
          </div>
          <div className="text-gray-500">{notes.length} 篇笔记</div>
        </Header>

        <Content className="p-6 bg-gray-50">
          <Spin spinning={loading}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {notes.map(note => (
                <Card 
                  key={note.id}
                  hoverable
                  onClick={() => navigate(`/note/${note.id}`)}
                  className="rounded-xl overflow-hidden"
                  style={{ borderTop: `4px solid ${note.color || '#1890ff'}` }}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg m-0 truncate flex-1">{note.title}</h3>
                    <Button 
                      type="text" 
                      icon={note.is_favorite ? <StarFilled className="text-yellow-500" /> : <StarOutlined />}
                      onClick={(e) => toggleFavorite(note.id, e)}
                    />
                  </div>
                  <p className="text-gray-500 text-sm line-clamp-3 mb-4">{getPreview(note.content)}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400">{formatDate(note.updated_at)}</span>
                    <div onClick={e => e.stopPropagation()}>
                      <Dropdown menu={exportMenu(note.id)} trigger={['click']}>
                        <Button type="text" icon={<ExportOutlined />} size="small" />
                      </Dropdown>
                      <Button type="text" icon={<DeleteOutlined />} size="small" danger onClick={(e) => deleteNote(note.id, e)} />
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {notes.length === 0 && !loading && (
              <Empty description="暂无笔记">
                <Button type="primary" onClick={() => navigate('/note/new')}>创建第一个笔记</Button>
              </Empty>
            )}
          </Spin>
        </Content>
      </Layout>
    </Layout>
  )
}
