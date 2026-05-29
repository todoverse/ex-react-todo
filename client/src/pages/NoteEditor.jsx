import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Layout, Input, Button, message, ColorPicker, Dropdown, Space } from 'antd'
import { ArrowLeftOutlined, SaveOutlined, StarOutlined, StarFilled, ExportOutlined, FileTextOutlined, PictureOutlined } from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import axios from 'axios'

const { Content, Sider } = Layout

export default function NoteEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [note, setNote] = useState(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [color, setColor] = useState('#1890ff')
  const [saving, setSaving] = useState(false)
  const [isFavorite, setIsFavorite] = useState(false)

  useEffect(() => {
    if (id) {
      fetchNote()
    }
  }, [id])

  const fetchNote = async () => {
    try {
      const { data } = await axios.get(`/api/notes/${id}`)
      setNote(data.note)
      setTitle(data.note.title)
      setContent(data.note.content)
      setColor(data.note.color || '#1890ff')
      setIsFavorite(data.note.is_favorite === 1)
    } catch (error) {
      message.error('笔记不存在')
      navigate('/')
    }
  }

  const saveNote = async () => {
    if (!title.trim()) {
      message.warning('请输入标题')
      return
    }

    setSaving(true)
    try {
      if (id) {
        await axios.put(`/api/notes/${id}`, { title, content, color })
      } else {
        const { data } = await axios.post('/api/notes', { title, content, color })
        navigate(`/note/${data.note.id}`, { replace: true })
      }
      message.success('保存成功')
    } catch (error) {
      message.error('保存失败')
    } finally {
      setSaving(false)
    }
  }

  const toggleFavorite = async () => {
    try {
      const newValue = !isFavorite
      setIsFavorite(newValue)
      await axios.put(`/api/notes/${id}`, { is_favorite: newValue ? 1 : 0 })
      message.success(newValue ? '已收藏' : '已取消收藏')
    } catch (error) {
      message.error('操作失败')
    }
  }

  const exportMenu = {
    items: [
      { key: 'md', icon: <FileTextOutlined />, label: '导出为 Markdown', onClick: () => exportAs('md') },
      { key: 'pdf', icon: <FileTextOutlined />, label: '导出为 PDF', onClick: () => exportAs('pdf') },
      { key: 'image', icon: <PictureOutlined />, label: '导出为图片', onClick: () => exportAs('image') },
    ]
  }

  const exportAs = async (format) => {
    try {
      if (format === 'md') {
        const blob = new Blob([content], { type: 'text/markdown' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${title}.md`
        a.click()
        URL.revokeObjectURL(url)
      } else if (format === 'pdf' || format === 'image') {
        const { data } = await axios.get(`/api/notes/${id}/export/${format}`)
        const printWindow = window.open('', '_blank')
        printWindow.document.write(data.html)
        printWindow.document.close()
        if (format === 'pdf') {
          printWindow.onload = () => printWindow.print()
        } else {
          const { default: html2canvas } = await import('html2canvas')
          await new Promise(resolve => setTimeout(resolve, 500))
          const canvas = await html2canvas(printWindow.document.body, { scale: 2 })
          const link = document.createElement('a')
          link.download = `${title}.png`
          link.href = canvas.toDataURL('image/png')
          link.click()
          printWindow.close()
        }
      }
      message.success('导出成功')
    } catch (error) {
      message.error('导出失败')
    }
  }

  return (
    <Layout className="min-h-screen">
      <div className="!bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center flex-1">
          <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/')} className="mr-4" />
          <Input 
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="笔记标题"
            variant="borderless"
            className="text-xl font-semibold flex-1"
            size="large"
          />
        </div>
        <Space>
          <ColorPicker value={color} onChange={c => setColor(c.toHexString())} />
          {id && (
            <>
              <Button 
                icon={isFavorite ? <StarFilled className="text-yellow-500" /> : <StarOutlined />}
                onClick={toggleFavorite}
              >
                {isFavorite ? '已收藏' : '收藏'}
              </Button>
              <Dropdown menu={exportMenu} trigger={['click']}>
                <Button icon={<ExportOutlined />}>导出</Button>
              </Dropdown>
            </>
          )}
          <Button type="primary" icon={<SaveOutlined />} onClick={saveNote} loading={saving}>
            保存
          </Button>
        </Space>
      </div>

      <Layout>
        <Content className="p-0">
          <div className="h-full flex flex-col" style={{ height: 'calc(100vh - 64px)' }}>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="开始编写您的笔记... (支持 Markdown 语法)"
              className="flex-1 w-full p-6 resize-none border-0 focus:outline-none text-base font-mono"
              style={{ background: '#fafafa' }}
            />
          </div>
        </Content>

        <Sider width="50%" theme="light" className="border-l border-gray-200 overflow-auto" style={{ height: 'calc(100vh - 64px)' }}>
          <div className="p-6">
            <div className="text-sm text-gray-500 mb-4 border-b pb-2">预览</div>
            <div className="markdown-body">
              <ReactMarkdown>{content || '*开始编写内容...*'}</ReactMarkdown>
            </div>
          </div>
        </Sider>
      </Layout>
    </Layout>
  )
}
