import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })

  const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')
  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  console.log('[notify-new-comment] 함수 시작')
  console.log('[notify-new-comment] RESEND_API_KEY 설정 여부:', !!RESEND_API_KEY)

  if (!RESEND_API_KEY) {
    console.error('[notify-new-comment] RESEND_API_KEY 환경변수가 없습니다!')
    return new Response(JSON.stringify({ error: 'RESEND_API_KEY not set' }), { status: 500, headers: CORS })
  }

  try {
    const body = await req.json()
    console.log('[notify-new-comment] 수신 payload:', JSON.stringify(body))
    const { commenterName, commentContent, postAuthorName, postContent, cellName } = body

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)
    const { data: admins, error: dbError } = await supabase
      .from('profiles')
      .select('email, name')
      .in('role', ['superadmin', 'celleader'])

    if (dbError) {
      console.error('[notify-new-comment] Supabase 쿼리 오류:', dbError.message)
      return new Response(JSON.stringify({ error: dbError.message }), { status: 500, headers: CORS })
    }

    console.log('[notify-new-comment] 수신 관리자 목록:', JSON.stringify(admins))

    if (!admins || admins.length === 0) {
      console.log('[notify-new-comment] 관리자가 없어 발송 중단')
      return new Response(JSON.stringify({ ok: true, sent: 0 }), { status: 200, headers: CORS })
    }

    const toList = admins.map((a: { email: string }) => a.email)
    const postPreview = postContent?.length > 60 ? postContent.slice(0, 60) + '…' : postContent
    const commentPreview = commentContent?.length > 100 ? commentContent.slice(0, 100) + '…' : commentContent

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: '기도 더하기 <onboarding@resend.dev>',
        to: toList,
        subject: `[기도 더하기] ${cellName} — ${commenterName}님이 댓글을 달았습니다`,
        html: `
          <div style="font-family:-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;">
            <h2 style="color:#1a1a1a;font-size:18px;margin-bottom:8px;">💬 새 댓글</h2>
            <p style="color:#666;font-size:14px;margin-bottom:16px;">${cellName} · ${commenterName}님</p>
            <div style="background:#f0f0f5;border-radius:8px;padding:12px;font-size:13px;color:#888;margin-bottom:10px;line-height:1.5;">
              <span style="font-weight:600;color:#555;">${postAuthorName}님의 기도 제목:</span><br/>
              ${postPreview}
            </div>
            <div style="background:#f5f5f7;border-radius:12px;padding:16px;font-size:15px;color:#1a1a1a;line-height:1.6;">
              ${commentPreview}
            </div>
            <p style="color:#aaa;font-size:12px;margin-top:24px;">기도 더하기 앱에서 확인하세요.</p>
          </div>
        `,
      }),
    })

    const resendBody = await resendRes.json()
    console.log('[notify-new-comment] Resend 응답 status:', resendRes.status)
    console.log('[notify-new-comment] Resend 응답 body:', JSON.stringify(resendBody))

    if (!resendRes.ok) {
      console.error('[notify-new-comment] Resend 발송 실패:', resendRes.status, JSON.stringify(resendBody))
      return new Response(JSON.stringify({ error: resendBody }), { status: 502, headers: CORS })
    }

    return new Response(JSON.stringify({ ok: true, sent: toList.length }), { status: 200, headers: CORS })
  } catch (e) {
    console.error('[notify-new-comment] 예외 발생:', String(e))
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: CORS })
  }
})
