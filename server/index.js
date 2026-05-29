const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { marked } = require('marked');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3002;
const JWT_SECRET = 'express-react-note-secret-key';

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Database setup
const db = new Database(path.join(__dirname, 'note.db'));
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT DEFAULT '',
    color TEXT DEFAULT '#1890ff',
    is_favorite INTEGER DEFAULT 0,
    is_archived INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Create default users
const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, email, password, is_admin) VALUES (?, ?, ?, ?)').run('admin', 'admin@example.com', hashedPassword, 1);
  console.log('✅ Admin user created (admin/admin123)');
}

const testExists = db.prepare('SELECT id FROM users WHERE username = ?').get('testuser');
if (!testExists) {
  const hashedPassword = bcrypt.hashSync('test123', 10);
  const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run('testuser', 'test@example.com', hashedPassword);
  
  // Create sample notes
  const sampleNotes = [
    { 
      title: '🎉 欢迎使用 Note App', 
      content: `# 欢迎使用 Note App

这是一个支持 **Markdown** 的笔记应用，可以导出为多种格式。

## 功能特点

- 📝 Markdown 编辑
- 📤 导出为 MD / PDF / 图片
- ⭐ 收藏功能
- 🎨 自定义颜色
- 🔍 快速搜索

## 导出功能

点击右上角的导出按钮，可以选择：
- **Markdown** - 保持原始格式
- **PDF** - 打印友好的文档
- **图片** - PNG 格式截图

## 代码示例

\`\`\`javascript
const greeting = "Hello, World!";
console.log(greeting);
\`\`\`

> 祝您使用愉快！`, 
      color: '#722ed1',
      is_favorite: 1
    },
    { 
      title: '📚 JavaScript 学习笔记', 
      content: `# JavaScript 核心概念

## 变量声明

\`\`\`javascript
// ES6 变量声明
const name = "Note App";  // 常量
let version = 1.0;        // 可变变量
\`\`\`

## 箭头函数

\`\`\`javascript
const add = (a, b) => a + b;
const greet = name => \`Hello, \${name}!\`;
\`\`\`

## 数组方法

| 方法 | 说明 |
|------|------|
| map | 映射 |
| filter | 过滤 |
| reduce | 归约 |

## Promise

\`\`\`javascript
const fetchData = async () => {
  const response = await fetch('/api/data');
  return response.json();
};
\`\`\``, 
      color: '#13c2c2'
    },
    { 
      title: '✅ 待办事项', 
      content: `# 本周待办

## 高优先级
- [x] 完成项目初始化
- [x] 实现用户认证
- [ ] 编写单元测试

## 中优先级
- [ ] 优化性能
- [ ] 添加更多导出格式

## 低优先级
- [ ] 完善文档
- [ ] 国际化支持

---

**进度**: 2/6 完成`, 
      color: '#52c41a'
    },
    { 
      title: '💡 创意想法', 
      content: `# 产品创意

## 1. 智能笔记分类
使用 AI 自动为笔记分类和打标签

## 2. 协作功能
支持多人实时协作编辑

## 3. 版本历史
自动保存历史版本，随时回滚

## 4. 模板市场
分享和使用笔记模板

---

> 创意是将想法变成现实的桥梁`, 
      color: '#fa8c16'
    },
  ];
  
  const insertNote = db.prepare('INSERT INTO notes (user_id, title, content, color, is_favorite) VALUES (?, ?, ?, ?, ?)');
  for (const note of sampleNotes) {
    insertNote.run(result.lastInsertRowid, note.title, note.content, note.color || '#1890ff', note.is_favorite || 0);
  }
  
  console.log('✅ Test user created (testuser/test123)');
  console.log('✅ Sample notes created');
}

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '未登录' });
  
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: '登录已过期' });
  }
};

// Routes - Auth
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  
  if (!user.is_active) return res.status(401).json({ error: '账户已被禁用' });
  
  const token = jwt.sign({ id: user.id, username: user.username, email: user.email, is_admin: user.is_admin }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, username: user.username, email: user.email, is_admin: user.is_admin } });
});

app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  
  if (password.length < 6) return res.status(400).json({ error: '密码长度至少6位' });
  
  const existing = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
  if (existing) return res.status(400).json({ error: '用户名或邮箱已存在' });
  
  const hashedPassword = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(username, email, hashedPassword);
  
  const token = jwt.sign({ id: result.lastInsertRowid, username, email, is_admin: 0 }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: result.lastInsertRowid, username, email, is_admin: 0 } });
});

app.get('/api/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, username, email, is_admin, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ user });
});

// Routes - Notes
app.get('/api/notes', authMiddleware, (req, res) => {
  const { search, favorite, archived } = req.query;
  let query = 'SELECT * FROM notes WHERE user_id = ?';
  const params = [req.user.id];
  
  if (search) {
    query += ' AND (title LIKE ? OR content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  
  if (favorite === 'true') {
    query += ' AND is_favorite = 1';
  }
  
  if (archived === 'true') {
    query += ' AND is_archived = 1';
  } else {
    query += ' AND is_archived = 0';
  }
  
  query += ' ORDER BY is_favorite DESC, updated_at DESC';
  
  const notes = db.prepare(query).all(...params);
  res.json({ notes });
});

app.get('/api/notes/:id', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  res.json({ note });
});

app.post('/api/notes', authMiddleware, (req, res) => {
  const { title, content, color } = req.body;
  const result = db.prepare('INSERT INTO notes (user_id, title, content, color) VALUES (?, ?, ?, ?)').run(
    req.user.id, title, content || '', color || '#1890ff'
  );
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.json({ note });
});

app.put('/api/notes/:id', authMiddleware, (req, res) => {
  const { title, content, color, is_favorite, is_archived } = req.body;
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  db.prepare('UPDATE notes SET title = ?, content = ?, color = ?, is_favorite = ?, is_archived = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
    title ?? note.title,
    content ?? note.content,
    color ?? note.color,
    is_favorite ?? note.is_favorite,
    is_archived ?? note.is_archived,
    req.params.id
  );
  
  const updated = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  res.json({ note: updated });
});

app.delete('/api/notes/:id', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Export endpoints
app.get('/api/notes/:id/export/md', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  res.setHeader('Content-Type', 'text/markdown');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(note.title)}.md"`);
  res.send(note.content);
});

app.get('/api/notes/:id/export/html', authMiddleware, (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  const htmlContent = marked(note.content);
  const fullHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${note.title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.6; }
    h1 { border-bottom: 2px solid #eee; padding-bottom: 10px; }
    pre { background: #f5f5f5; padding: 15px; border-radius: 5px; overflow-x: auto; }
    code { background: #f5f5f5; padding: 2px 5px; border-radius: 3px; }
    pre code { background: none; padding: 0; }
    blockquote { border-left: 4px solid #ddd; margin: 0; padding-left: 20px; color: #666; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; }
    img { max-width: 100%; }
  </style>
</head>
<body>
  <h1>${note.title}</h1>
  ${htmlContent}
  <hr>
  <p style="color: #999; font-size: 12px;">导出时间: ${new Date().toLocaleString('zh-CN')}</p>
</body>
</html>`;
  
  res.json({ html: fullHtml, title: note.title });
});

app.get('/api/notes/:id/export/pdf', authMiddleware, async (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  const htmlContent = marked(note.content);
  const fullHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${note.title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; line-height: 1.6; }
    h1 { border-bottom: 2px solid #eee; padding-bottom: 10px; }
    pre { background: #f5f5f5; padding: 15px; border-radius: 5px; overflow-x: auto; }
    code { background: #f5f5f5; padding: 2px 5px; border-radius: 3px; }
    pre code { background: none; padding: 0; }
    blockquote { border-left: 4px solid #ddd; margin: 0; padding-left: 20px; color: #666; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; }
  </style>
</head>
<body>
  <h1>${note.title}</h1>
  ${htmlContent}
</body>
</html>`;
  
  res.json({ html: fullHtml, title: note.title });
});

app.get('/api/notes/:id/export/image', authMiddleware, async (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!note) return res.status(404).json({ error: '笔记不存在' });
  
  const htmlContent = marked(note.content);
  const fullHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 30px; background: white; width: 800px; }
    h1 { margin-top: 0; }
    pre { background: #f5f5f5; padding: 15px; border-radius: 5px; }
    code { background: #f5f5f5; padding: 2px 5px; border-radius: 3px; }
    pre code { background: none; }
    blockquote { border-left: 4px solid #ddd; margin: 0; padding-left: 20px; color: #666; }
  </style>
</head>
<body>
  <h1>${note.title}</h1>
  ${htmlContent}
</body>
</html>`;
  
  res.json({ html: fullHtml, title: note.title });
});

// Routes - Users (Admin)
app.get('/api/users', authMiddleware, (req, res) => {
  if (!req.user.is_admin) return res.status(403).json({ error: '权限不足' });
  const users = db.prepare('SELECT id, username, email, is_admin, is_active, created_at FROM users ORDER BY created_at DESC').all();
  res.json({ users });
});

app.put('/api/users/:id', authMiddleware, (req, res) => {
  if (!req.user.is_admin) return res.status(403).json({ error: '权限不足' });
  
  const { username, email, password, is_admin, is_active } = req.body;
  
  if (password) {
    const hashedPassword = bcrypt.hashSync(password, 10);
    db.prepare('UPDATE users SET username = ?, email = ?, password = ?, is_admin = ?, is_active = ? WHERE id = ?').run(
      username, email, hashedPassword, is_admin ? 1 : 0, is_active ? 1 : 0, req.params.id
    );
  } else {
    db.prepare('UPDATE users SET username = ?, email = ?, is_admin = ?, is_active = ? WHERE id = ?').run(
      username, email, is_admin ? 1 : 0, is_active ? 1 : 0, req.params.id
    );
  }
  
  res.json({ success: true });
});

app.delete('/api/users/:id', authMiddleware, (req, res) => {
  if (!req.user.is_admin) return res.status(403).json({ error: '权限不足' });
  if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: '不能删除自己' });
  
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API Server running at http://localhost:${PORT}`);
});

module.exports = app;
