import { T } from '../lib/tokens'

export default function Avatar({ name, photoUrl, size = 36, onClick }) {
  const initials = (name ?? '?').slice(0, 1).toUpperCase()

  const style = {
    width: size,
    height: size,
    borderRadius: '50%',
    background: T.blueLight,
    color: T.blue,
    fontWeight: 700,
    fontSize: size * 0.4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    cursor: onClick ? 'pointer' : 'default',
    overflow: 'hidden',
  }

  if (photoUrl) {
    return (
      <div style={style} onClick={onClick}>
        <img src={photoUrl} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    )
  }

  return (
    <div style={style} onClick={onClick}>
      {initials}
    </div>
  )
}
