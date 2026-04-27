import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T, timeAgo } from '../lib/tokens'
import Avatar from './Avatar'
import Sheet from './Sheet'

export default function CommentSheet({ post, open, onClose }) {
  const { user, profile, cell } = useAuth()
  const [comments, setComments] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  const LINE_H = 21   // 14px * 1.5 line-height
  const MIN_H = LINE_H
  const MAX_H = LINE_H * 5

  const resizeTextarea = (el) => {
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(Math.max(el.scrollHeight, MIN_H), MAX_H)}px`
  }

  const handleChange = (e) => {
    setText(e.target.value)
    resizeTextarea(e.target)
  }

  useEffect(() => {
    if (open && post) {
      fetchComments()
      setTimeout(() => {
        inputRef.current?.focus()
        resizeTextarea(inputRef.current)
      }, 350)
    }
    if (!open) {
      setComments([])
      setText('')
      if (inputRef.current) inputRef.current.style.height = `${MIN_H}px`
    }
  }, [open, post?.id])

  const fetchComments = async () => {
    const { data } = await supabase
      .from('comments')
      .select('*, profiles:user_id(name, photo_url)')
      .eq('post_id', post.id)
      .order('created_at')
    setComments(data ?? [])
  }

  const submit = async () => {
    if (!text.trim() || loading) return
    setLoading(true)
    const newComment = {
      id: crypto.randomUUID(),
      post_id: post.id,
      user_id: user.id,
      content: text.trim(),
      created_at: new Date().toISOString(),
      profiles: { name: profile?.name, photo_url: profile?.photo_url },
    }
    setComments(prev => [...prev, newComment])
    setText('')
    await supabase.from('comments').insert({
      post_id: post.id,
      user_id: user.id,
      content: text.trim(),
    })
    supabase.functions.invoke('notify-new-comment', {
      body: {
        postId: post.id,
        commenterName: profile?.name ?? '멤버',
        commentContent: text.trim(),
        postAuthorName: post.profiles?.name ?? '멤버',
        postContent: post.content,
        cellName: cell?.name ?? '',
      },
    }).catch(() => {})
    setLoading(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }

  return (
    <Sheet open={open} onClose={onClose} title="댓글" fullHeight>
      {/* Comment list */}
      <div style={{ padding: '4px 20px 80px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {comments.length === 0 && (
          <p style={{ textAlign: 'center', color: T.tertiary, fontSize: 14, padding: '24px 0' }}>
            첫 댓글을 남겨보세요 💬
          </p>
        )}
        {comments.map(c => (
          <div key={c.id} style={{ display: 'flex', gap: 10 }}>
            <Avatar name={c.profiles?.name} photoUrl={c.profiles?.photo_url} size={32} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', marginBottom: 3 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: T.primary }}>{c.profiles?.name}</span>
                <span style={{ fontSize: 11, color: T.tertiary }}>{timeAgo(c.created_at)}</span>
              </div>
              <p style={{ fontSize: 14, color: T.primary, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{c.content}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Input bar */}
      <div style={{
        position: 'sticky', bottom: 0,
        background: T.white,
        padding: '10px 16px 16px',
        borderTop: `1px solid ${T.divider}`,
        display: 'flex', gap: 8, alignItems: 'flex-end',
      }}>
        <Avatar name={profile?.name} photoUrl={profile?.photo_url} size={32} />
        <div style={{ flex: 1, background: T.inputBg, borderRadius: T.r.input, padding: '8px 12px' }}>
          <textarea
            ref={inputRef}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKey}
            placeholder="댓글을 입력하세요…"
            rows={1}
            style={{
              width: '100%', background: 'none', border: 'none', outline: 'none',
              fontSize: 14, color: T.primary, lineHeight: 1.5,
              height: LINE_H, minHeight: MIN_H, maxHeight: MAX_H,
              overflowY: 'auto', display: 'block',
            }}
          />
        </div>
        <button
          onClick={submit}
          disabled={!text.trim() || loading}
          style={{
            background: text.trim() ? T.blue : T.divider,
            color: T.white, borderRadius: 8,
            width: 36, height: 36,
            fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, transition: 'background 0.15s',
          }}
        >
          ↑
        </button>
      </div>
    </Sheet>
  )
}
