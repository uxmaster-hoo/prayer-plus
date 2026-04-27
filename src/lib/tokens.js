export const T = {
  bg: '#F2F4F6',
  white: '#FFFFFF',
  primary: '#191F28',
  secondary: '#6B7684',
  tertiary: '#B0B8C1',
  blue: '#3182F6',
  blueLight: '#EFF6FF',
  green: '#0DC484',
  greenLight: '#E8FAF4',
  red: '#F04452',
  divider: '#F2F4F6',
  inputBg: '#F2F4F6',
  r: { card: 16, btn: 12, input: 12 },
  shadow: { card: '0 1px 8px rgba(0,0,0,0.07)' },
}

export const timeAgo = (dateStr) => {
  const diff = (Date.now() - new Date(dateStr)) / 1000
  if (diff < 60) return '방금'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}일 전`
  return new Date(dateStr).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}
