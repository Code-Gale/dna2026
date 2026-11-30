import { ImageResponse } from 'next/og'

export const alt = 'Lagos Province 38 Teenagers — Dinner & Awards Night 2026'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: 'linear-gradient(145deg, #7a1028 0%, #650b20 35%, #350710 70%, #1a0409 100%)',
          color: '#f8f0e5',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 80,
              height: 80,
              border: '2px solid #b99762',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 44,
              fontWeight: 700,
              fontFamily: 'Georgia, serif',
            }}
          >
            38
          </div>
          <div
            style={{
              fontSize: 22,
              letterSpacing: 6,
              fontFamily: 'system-ui, sans-serif',
              color: '#e6d2b2',
            }}
          >
            LAGOS PROVINCE · TEENAGERS
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              fontSize: 76,
              lineHeight: 1.02,
              fontFamily: 'Georgia, serif',
              fontWeight: 400,
              maxWidth: 900,
            }}
          >
            Dinner &amp; Awards Night
          </div>
          <div style={{ fontSize: 38, color: '#e6d2b2', fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>
            Divinely Gifted
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 24,
              fontFamily: 'system-ui, sans-serif',
              color: '#d4af6a',
              letterSpacing: 2,
            }}
          >
            30 DECEMBER 2026 · DESTINY SANCTUARY, EGBEDA, LAGOS
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 20,
            fontFamily: 'system-ui, sans-serif',
            color: '#c5b4a1',
          }}
        >
          <span>Register for LP38AR 2026</span>
          <span>2026</span>
        </div>
      </div>
    ),
    { ...size }
  )
}