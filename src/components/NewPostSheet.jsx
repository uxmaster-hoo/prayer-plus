import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'
import Sheet from './Sheet'

// editPost prop이 있으면 수정 모드, 없으면 작성 모드
export default function NewPostSheet({ open, onClose, onCreated, editPost, onUpdated }) {
  const { user, cell } = useAuth()
  const isEdit = !!editPost

  const [content, setContent] = useState('')
  const [bibleChapters, setBibleChapters] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // 수정 모드 진입 시 기존 값 채우기
  useEffect(() => {
    if (open && isEdit) {
      setContent(editPost.content ?? '')
      setBibleChapters(editPost.bible_chapters > 0 ? String(editPost.bible_chapters) : '')
    }
    if (!open) {
      setContent('')
      setBibleChapters('')
      setError('')
    }
  }, [open, editPost])

  const handleClose = () => {
    setContent('')
    setBibleChapters('')
    setError('')
    onClose()
  }

  const submit = async () => {
    if (!content.trim()) { setError('기도 제목을 입력해주세요.'); return }
    setLoading(true)
    setError('')

    if (isEdit) {
      const { data, error: err } = await supabase
        .from('posts')
        .update({
          content: content.trim(),
          bible_chapters: parseInt(bibleChapters) || 0,
        })
        .eq('id', editPost.id)
        .select('*, profiles:user_id(name, photo_url)')
        .single()
      setLoading(false)
      if (err) { setError(err.message); return }
      onUpdated?.(data)
    } else {
      if (!cell) { setError('셀에 소속되어 있지 않습니다.'); setLoading(false); return }
      const { data, error: err } = await supabase
        .from('posts')
        .insert({
          cell_id: cell.id,
          user_id: user.id,
          content: content.trim(),
          bible_chapters: parseInt(bibleChapters) || 0,
        })
        .select('*, profiles:user_id(name, photo_url)')
        .single()
      setLoading(false)
      if (err) { setError(err.message); return }
      onCreated?.(data)
      supabase.functions.invoke('notify-new-post', {
        body: {
          postId: data.id,
          authorName: data.profiles?.name ?? '멤버',
          content: content.trim(),
          cellName: cell.name,
        },
      }).catch(() => {})
    }
    handleClose()
  }

  return (
    <Sheet open={open} onClose={handleClose} title={isEdit ? '기도 제목 수정' : '기도 제목 작성'} fullHeight>
      <div style={{ padding: '8px 20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary, display: 'block', marginBottom: 6 }}>
            기도 제목 *
          </label>
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="나눌 기도 제목을 입력하세요…"
            rows={5}
            autoFocus
            style={{
              width: '100%', padding: '12px 14px',
              background: T.inputBg, border: 'none', outline: 'none',
              borderRadius: T.r.input, fontSize: 15, color: T.primary,
              lineHeight: 1.65,
            }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 6 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: T.secondary }}>
              📖 이번주 읽은 말씀
            </label>
            <span style={{ fontSize: 11, color: T.tertiary }}>(전체 통계로 집계됩니다)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="number"
              min="0"
              max="200"
              value={bibleChapters}
              onChange={e => setBibleChapters(e.target.value)}
              placeholder="0"
              style={{
                width: 80, padding: '10px 14px',
                background: T.inputBg, border: 'none', outline: 'none',
                borderRadius: T.r.input, fontSize: 15, color: T.primary,
              }}
            />
            <span style={{ fontSize: 14, color: T.secondary }}>장</span>
          </div>
        </div>

        {error && <p style={{ fontSize: 13, color: T.red }}>{error}</p>}

        <button
          onClick={submit}
          disabled={loading || !content.trim()}
          style={{
            width: '100%', padding: '14px',
            background: content.trim() ? T.blue : T.tertiary,
            color: T.white, borderRadius: T.r.btn,
            fontSize: 15, fontWeight: 700,
            transition: 'background 0.15s',
          }}
        >
          {loading ? (isEdit ? '저장 중…' : '등록 중…') : (isEdit ? '수정 저장' : '기도 제목 올리기')}
        </button>
      </div>
    </Sheet>
  )
}
