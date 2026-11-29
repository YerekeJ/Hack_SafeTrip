/** Собственные схематичные иллюстрации (не фотографии). */
type ArtId = 'hero' | 'bozzhyra' | 'tuzbair' | 'beket';
/** Иллюстрация по месту или его типу: святыня, солончак, природа, посёлок. */
export function artFor(id: string, type?: string): ArtId {
  if (id === 'tuzbair' || id === 'karagie') return 'tuzbair';
  if (type === 'sacred') return 'beket';
  if (type === 'nature') return 'bozzhyra';
  return 'hero';
}
export default function Art({ id }: { id: ArtId }) {
  const sky = { hero: '#f2b96b', bozzhyra: '#9fd0e3', tuzbair: '#c4dbe8', beket: '#f0c98f' }[id];
  return (
    <svg className="art" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="400" height="200" fill={sky} />
      <circle cx="318" cy="58" r="22" fill="#fff4d6" />
      {id === 'tuzbair' ? (<>
        <path d="M0 78H150L166 90L184 82L205 128H0Z" fill="#f6f3ea" />
        <path d="M22 84V128M52 80V128M86 86V128M121 80V128M158 90V128" stroke="#d5cfbd" strokeWidth="6" />
        <path d="M0 128H400V200H0Z" fill="#e9f0f2" />
        <path d="M0 160L70 148L140 166L235 146L310 168L400 150M140 166L165 200M235 146L215 128" stroke="#b9cbd2" fill="none" />
      </>) : id === 'beket' ? (<>
        <path d="M0 96L70 74L150 80L230 62L400 92V200H0Z" fill="#d9b98c" />
        <path d="M0 126L120 112L250 124L400 108V200H0Z" fill="#c29a6c" />
        <path d="M168 152V128Q200 94 232 128V152Z" fill="#f3e6cc" />
        <path d="M190 152V138Q200 125 210 138V152Z" fill="#5b4330" />
        <path d="M0 152H400V200H0Z" fill="#a97f55" />
      </>) : (<>
        <path d="M0 108H70L82 96H128L140 112H400V200H0Z" fill="#e8dfcc" />
        <path d="M188 150L222 58L232 80L240 66L270 150Z" fill="#f7f2e6" />
        <path d="M222 58L232 80L240 66L270 150H238Z" fill="#d8ccb2" />
        <path d="M0 142Q90 122 190 150T400 136V200H0Z" fill="#cdb894" />
        <path d="M0 172Q130 150 260 176T400 168V200H0Z" fill="#a88f6b" />
      </>)}
    </svg>
  );
}
