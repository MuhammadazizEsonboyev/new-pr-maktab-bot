import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Alert, Button } from '../components/ui'
import { botLink, haptic, openLink } from '../lib/telegram'

/** Botda ism-familiya va telefon yubormagan o'quvchi uchun ekran */
export default function RegisterGate() {
  const { reload } = useAuth()
  const [checking, setChecking] = useState(false)
  const [notYet, setNotYet] = useState(false)
  const link = botLink()

  const check = async () => {
    setChecking(true)
    setNotYet(false)
    await reload()
    setChecking(false)
    // reload dan keyin ham shu ekranda qolsak — hali ro'yxatdan o'tilmagan
    setNotYet(true)
    haptic('warning')
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10 safe-top">
      <div className="text-center">
        <span className="inline-grid h-20 w-20 animate-pop place-items-center rounded-[26px] bg-brand text-4xl shadow-soft">
          📝
        </span>
        <h1 className="mt-5 text-[24px] font-extrabold tracking-tight">Ro‘yxatdan o‘ting</h1>
        <p className="mx-auto mt-1.5 max-w-[34ch] text-[15px] text-ink-mute">
          Test yechish uchun botda ism-familiyangiz va telefon raqamingizni yuborishingiz kerak.
        </p>
      </div>

      <ol className="panel mt-8 space-y-2 text-[14px] leading-snug text-ink-soft">
        <li>1. Botga o‘ting va <b>/start</b> bosing.</li>
        <li>2. <b>Ism va familiyangizni</b> yozing.</li>
        <li>3. «📱 Raqamni yuborish» tugmasini bosing.</li>
        <li>4. Shu yerga qaytib, «Tekshirish» ni bosing.</li>
      </ol>

      <div className="mt-5 space-y-2.5">
        {notYet && !checking && <Alert tone="flame">Hali ro‘yxatdan o‘tmagansiz. Botda ism va raqamingizni yuboring.</Alert>}
        {link && (
          <Button
            onClick={() => {
              haptic('light')
              setNotYet(false)
              openLink(link)
            }}
          >
            🤖 Botga o‘tish
          </Button>
        )}
        <Button tone="mint" onClick={check} loading={checking}>
          ✅ Ro‘yxatdan o‘tdim — tekshirish
        </Button>
      </div>
    </div>
  )
}
