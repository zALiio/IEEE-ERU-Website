import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react'
import Meta from '../components/Meta'

const PERSONALITY_QUESTIONS = [
  {
    prompt: 'A plan comes together at short notice, but something still feels unfinished. What are you most likely to notice?',
    promptAr: 'اترتبت خطة بسرعة، بس حاسس إن لسه في حاجة ناقصة. إيه أكتر حاجة ممكن تاخد بالك منها؟',
    options: [
      { label: 'A handoff that could cause confusion later.', translation: 'خطوة بين شخص والتاني ممكن تعمل لخبطة بعدين.', position: 'Operations' },
      { label: 'A small change that could make the wait more enjoyable.', translation: 'تفصيلة بسيطة تخلي وقت الانتظار ألطف.', position: 'Event Planning' },
      { label: 'Whether every part gives the same overall impression.', translation: 'هل كل التفاصيل ماشية مع نفس الإحساس العام؟', position: 'Graphic Designing' },
      { label: 'Someone who might be interested but has not heard about it yet.', translation: 'مين ممكن يكون مهتم ولسه ما سمعش عن الموضوع؟', position: 'Marketing' },
    ],
  },
  {
    prompt: 'After a full day, people remember different moments. Which one would stay with you?',
    promptAr: 'بعد يوم طويل، كل واحد بيفتكر لحظة مختلفة. أنهي لحظة غالبًا هتفضل في دماغك؟',
    options: [
      { label: 'The moment the room’s mood shifted and people joined in.', translation: 'اللحظة اللي جو المكان اتغير فيها والناس بدأت تشارك.', position: 'Event Planning' },
      { label: 'A quiet sign that someone felt more comfortable being there.', translation: 'إشارة بسيطة بتبين إن حد بقى مرتاح أكتر.', position: 'Human Resources' },
      { label: 'A fleeting expression that seemed to sum up the day.', translation: 'تعبير عدى بسرعة، بس كأنه حكى اليوم كله.', position: 'Multi Media' },
      { label: 'A conversation that helped two unfamiliar groups understand each other.', translation: 'كلام بين ناس ماكانوش يعرفوا بعض وساعدهم يفهموا بعض.', position: 'Public Relations' },
    ],
  },
  {
    prompt: 'A team has plenty of ideas, but they are pulling in different directions. What would you naturally add?',
    promptAr: 'الفريق عنده أفكار كتير، بس كل فكرة رايحة في حتة. إيه اللي ممكن تضيفه بطبيعتك؟',
    options: [
      { label: 'A common thread that helps the separate ideas feel connected.', translation: 'خيط مشترك يخلي الأفكار المختلفة كأنها جزء من حاجة واحدة.', position: 'Graphic Designing' },
      { label: 'A clear sequence that lets one thought lead naturally to the next.', translation: 'ترتيب يخلي كل فكرة تسلّم للي بعدها بسلاسة.', position: 'Video Editing' },
      { label: 'A focus that makes the whole effort matter to the people it is for.', translation: 'زاوية تخلي اللي بنعمله مهم فعلًا للناس اللي بنعمله عشانهم.', position: 'Marketing' },
      { label: 'A way to make sure the quieter voices are part of the conversation.', translation: 'طريقة تشجع الناس الهادية إنها تدخل في الكلام.', position: 'Human Resources' },
    ],
  },
  {
    prompt: 'An unexpected change leaves a gap in a busy day. What would you be inclined to do?',
    promptAr: 'حصل تغيير مفاجئ وظهر وقت فاضي وسط يوم زحمة. غالبًا هتعمل إيه؟',
    options: [
      { label: 'Reorder what needs to happen so the rest of the day stays smooth.', translation: 'أرتب الأولويات من جديد عشان باقي اليوم يمشي من غير تعطيل.', position: 'Operations' },
      { label: 'Turn the pause into a moment people would not have expected.', translation: 'أحوّل الوقفة دي لحاجة لطيفة ومحدش كان متوقعها.', position: 'Event Planning' },
      { label: 'Check how the change affects the people involved and what they need.', translation: 'أطمن على الناس وأشوف التغيير مأثر عليهم إزاي وإيه اللي محتاجينه.', position: 'Human Resources' },
      { label: 'Keep everyone outside the immediate team informed and at ease.', translation: 'أخلي الناس اللي بره الفريق عارفين اللي بيحصل ومطمنين.', position: 'Public Relations' },
    ],
  },
  {
    prompt: 'You need to explain a complicated idea to people who are new to it. Where would you begin?',
    promptAr: 'محتاج تشرح فكرة معقدة لناس أول مرة يسمعوا عنها. هتبدأ منين؟',
    options: [
      { label: 'Find an everyday comparison that makes the idea easier to picture.', translation: 'أشبهها بحاجة من الحياة اليومية تخلي الصورة أبسط.', position: 'Graphic Designing' },
      { label: 'Arrange the explanation so each part makes the next one easier to follow.', translation: 'أرتب الشرح حتة حتة بحيث كل جزء يسهّل اللي بعده.', position: 'Video Editing' },
      { label: 'Start from what the listeners already care about.', translation: 'أبدأ من حاجة تهمهم فعلًا.', position: 'Marketing' },
      { label: 'Talk it through and adjust based on how people respond.', translation: 'أشرحها معاهم وأشوف تفاعلهم وأظبط كلامي على أساسه.', position: 'Public Relations' },
    ],
  },
  {
    prompt: 'Several people contribute pieces to a shared project. Which part would you find most satisfying?',
    promptAr: 'كذا حد شارك بجزء في مشروع واحد. أنهي جزء هتحس إنه ممتع بالنسبة لك؟',
    options: [
      { label: 'Finding an order that keeps the original meaning while making it easier to follow.', translation: 'ألاقي ترتيب يحافظ على المعنى ويخلي متابعة الشغل أسهل.', position: 'Video Editing' },
      { label: 'Noticing the small details that show what the experience felt like.', translation: 'ألاحظ التفاصيل الصغيرة اللي بتوضح إحساس التجربة.', position: 'Multi Media' },
      { label: 'Making sure every contribution reaches the right person at the right time.', translation: 'أتأكد إن كل مساهمة وصلت للشخص الصح في الوقت المناسب.', position: 'Operations' },
      { label: 'Helping contributors feel heard and able to do their best work.', translation: 'أساعد كل واحد يحس إن صوته مسموع ويقدر يطلع أحسن ما عنده.', position: 'Human Resources' },
    ],
  },
  {
    prompt: 'A new partner joins a project that is already underway. What would you focus on first?',
    promptAr: 'شريك جديد دخل مشروع شغال بالفعل. أول حاجة هتركز عليها إيه؟',
    options: [
      { label: 'Making sure both sides have a clear sense of what they can expect from each other.', translation: 'أوضح لكل طرف هو مستني إيه من التاني.', position: 'Public Relations' },
      { label: 'Helping them see how their contribution fits into the wider effort.', translation: 'أساعده يشوف مساهمته هتدخل فين وسط الصورة الكبيرة.', position: 'Human Resources' },
      { label: 'Understanding what would make the project meaningful to the people it serves.', translation: 'أفهم إيه اللي يخلي المشروع مهم فعلًا للناس اللي بنخدمهم.', position: 'Marketing' },
      { label: 'Getting a clear picture of what is already in motion and what comes next.', translation: 'أعرف إيه اللي بدأ وإيه الخطوة اللي جاية.', position: 'Operations' },
    ],
  },
  {
    prompt: 'An update that could be useful to many people gets very little response. What would you try to understand?',
    promptAr: 'معلومة ممكن تفيد ناس كتير، بس محدش تفاعل معاها تقريبًا. هتحاول تفهم إيه؟',
    options: [
      { label: 'Whether the main point is easy to notice and make sense of.', translation: 'هل الفكرة الأساسية باينة وسهل تتفهم؟', position: 'Graphic Designing' },
      { label: 'Whether it speaks to something the intended audience actually values.', translation: 'هل بتتكلم عن حاجة تهم الناس المقصودين فعلًا؟', position: 'Marketing' },
      { label: 'What people say when you ask them about it in a real conversation.', translation: 'الناس بتقول إيه لما تسألهم عنها في كلام مباشر؟', position: 'Public Relations' },
      { label: 'Whether the people sharing it have what they need to follow through.', translation: 'هل الناس اللي بتنقل المعلومة معاها اللي محتاجاه عشان تكمل؟', position: 'Operations' },
    ],
  },
  {
    prompt: 'There is a quiet stretch during a gathering, and people seem unsure what to do next. What feels natural to you?',
    promptAr: 'في تجمع، الجو هدي شوية والناس مش عارفة تعمل إيه بعد كده. إيه اللي هييجي في بالك؟',
    options: [
      { label: 'Offer a simple shared activity that gives the room a new rhythm.', translation: 'أقترح حاجة بسيطة الناس تعملها سوا وتغيّر جو المكان.', position: 'Event Planning' },
      { label: 'Notice the small unscripted moments that reveal the atmosphere.', translation: 'آخد بالي من اللحظات العفوية اللي بتوضح أجواء المكان.', position: 'Multi Media' },
      { label: 'Check in with anyone who seems left out of what is happening.', translation: 'أطمن على أي حد حاسس إنه مش داخل في اللي بيحصل.', position: 'Human Resources' },
      { label: 'Help the next part begin without making the pause feel abrupt.', translation: 'أساعد الجزء اللي بعده يبدأ من غير ما النقلة تبقى مفاجئة.', position: 'Operations' },
    ],
  },
  {
    prompt: 'When you look back on a collaboration that went well, what matters most to you?',
    promptAr: 'لما تفتكر تعاون نجح، إيه أكتر حاجة بتفرق معاك؟',
    options: [
      { label: 'That every part came together in a way that felt effortless to everyone.', translation: 'إن كل حاجة ركبت على بعض وسارت بسهولة بالنسبة للكل.', position: 'Operations' },
      { label: 'That the experience had a beginning, middle, and ending people could follow.', translation: 'إن التجربة كان ليها بداية ونص ونهاية والناس قدرت تتابعها.', position: 'Video Editing' },
      { label: 'That people can still recall the feeling of being there.', translation: 'إن الناس لسه فاكرة الإحساس اللي عاشته وقتها.', position: 'Multi Media' },
      { label: 'That the connection continues after the work itself is over.', translation: 'إن العلاقة فضلت مكملة حتى بعد ما الشغل خلص.', position: 'Public Relations' },
    ],
  },
]

const POSITION_COMMITTEES = {
  'Graphic Designing': 'Graphic Design',
  'Video Editing': 'Video Editing',
  'Multi Media': 'Multimedia',
  Marketing: 'Marketing',
  'Human Resources': 'Human Resources',
  'Public Relations': 'Public Relations',
  Operations: 'Operations',
  'Event Planning': 'Event Planning',
}

const PersonalityTestPage = () => {
  const [answers, setAnswers] = useState([])
  const [rankings, setRankings] = useState([])
  const [language, setLanguage] = useState('en')
  const testCardRef = useRef(null)

  const handleAnswer = (position) => {
    const nextAnswers = [...answers, position]
    setAnswers(nextAnswers)

    if (nextAnswers.length === PERSONALITY_QUESTIONS.length) {
      const counts = nextAnswers.reduce((totals, answer) => {
        totals[answer] = (totals[answer] || 0) + 1
        return totals
      }, {})
      const rankedTeams = Object.keys(POSITION_COMMITTEES)
        .filter((position) => counts[position] > 0)
        .map((position) => ({
          position,
          count: counts[position],
          lastSelectedAt: nextAnswers.lastIndexOf(position),
        }))
        .sort((a, b) => (
          b.count - a.count
          || b.lastSelectedAt - a.lastSelectedAt
        ))
      const uniquePercentages = rankedTeams.map((team) => {
        const tiedTeams = rankedTeams.filter((candidate) => candidate.count === team.count)
        const tiePosition = tiedTeams.findIndex((candidate) => candidate.position === team.position)
        const tieAdjustment = (tiedTeams.length - 1 - (2 * tiePosition)) * 0.1

        return {
          position: team.position,
          percentage: (team.count / PERSONALITY_QUESTIONS.length) * 100 + tieAdjustment,
        }
      })
      setRankings(uniquePercentages)
    }
  }

  const resetTest = () => {
    setAnswers([])
    setRankings([])
    testCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="join-page">
      <Meta
        title="Personality Test"
        description="Take the IEEE ERU personality test and discover which committee may suit your strengths."
      />
      <div className="join-glow-top" />

      <main className="join-container">
        <Link
          to="/join"
          className="mb-10 inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white/50 transition hover:text-primary"
        >
          <ArrowLeft size={16} /> {language === 'ar' ? 'الرجوع لصفحة الانضمام' : 'Back to Join Us'}
        </Link>

        <header className="join-hero-header">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="join-subtitle"
          >
            {language === 'ar' ? 'اكتشف نقاط قوتك' : 'Discover Your Strengths'}
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="join-title"
          >
            {language === 'ar'
              ? <>اختبار <span className="text-primary">الشخصية</span></>
              : <>PERSONALITY <span className="text-primary">TEST</span></>}
          </motion.h1>
          <p className="join-description-text" dir={language === 'ar' ? 'rtl' : 'ltr'}>
            {language === 'ar'
              ? 'اختار الإجابات اللي شبهك. الاختبار ده معمول عشان يساعدك تكتشف أنهي لجنة في IEEE ERU ممكن تناسبك.'
              : 'Choose the answers that feel most like you. This quick test is just a fun way to explore which IEEE ERU committee might fit your strengths.'}
          </p>
        </header>

        <motion.section
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          ref={testCardRef}
          className="form-card mx-auto max-w-4xl scroll-mt-24 sm:scroll-mt-28"
        >
          <div
            className="mb-8 flex justify-end gap-2"
            role="group"
            aria-label={language === 'ar' ? 'لغة الأسئلة' : 'Question language'}
          >
            <button
              type="button"
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
              className={`rounded-lg border px-4 py-2 text-xs font-bold transition ${language === 'en' ? 'border-primary/50 bg-primary/10 text-primary' : 'border-white/10 text-white/50 hover:text-white'}`}
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={language === 'ar'}
              onClick={() => setLanguage('ar')}
              className={`rounded-lg border px-4 py-2 text-xs font-bold transition ${language === 'ar' ? 'border-primary/50 bg-primary/10 text-primary' : 'border-white/10 text-white/50 hover:text-white'}`}
            >
              العربية
            </button>
          </div>
          {rankings.length > 0 ? (
            <div className="py-8 text-center">
              <Sparkles size={32} className="mx-auto mb-6 text-primary" />
              <p className="field-label">
                {language === 'ar' ? 'أقرب لجنة ليك هي' : 'Your story points toward'}
              </p>
              <h2 className="mt-3 text-3xl font-black text-white">
                {POSITION_COMMITTEES[rankings[0].position]}
              </h2>
              <p
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/50"
              >
                {language === 'ar'
                  ? 'دي نتيجة استرشادية تساعدك تاخد فكرة عن اللجان. تقدر تعرف أكتر عن كل لجنة وتختار اللي حاسس إنها مناسبة ليك.'
                  : 'This is a starting point to help you explore. You can learn about the committees and choose the position that feels right for you.'}
              </p>
              <div
                dir={language === 'ar' ? 'rtl' : 'ltr'}
                className={`mx-auto mt-10 max-w-2xl ${language === 'ar' ? 'text-right' : 'text-left'}`}
              >
                <h3 className="mb-5 text-xs font-black uppercase tracking-widest text-white/50">
                  {language === 'ar' ? 'نسبة توافقك مع كل لجنة' : 'Your team match percentages'}
                </h3>
                <div className="space-y-4">
                  {rankings.map(({ position, percentage }, index) => (
                    <div key={position} dir="ltr">
                      <div className="mb-2 flex items-center justify-between gap-4 text-sm">
                        <span className="font-bold text-white/80">
                          {POSITION_COMMITTEES[position]}
                        </span>
                        <span className="font-black text-primary">{Number(percentage.toFixed(1))}%</span>
                      </div>
                      <div
                        className="h-2 overflow-hidden rounded-full bg-white/10"
                        role="progressbar"
                        aria-label={language === 'ar'
                          ? `نسبة توافق ${POSITION_COMMITTEES[position]}`
                          : `${POSITION_COMMITTEES[position]} match`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 0.9, delay: index * 0.08, ease: 'easeOut' }}
                          className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-sky-500 via-cyan-300 to-blue-400 shadow-[0_0_14px_rgba(56,189,248,0.55)]"
                        >
                          <motion.div
                            initial={{ x: '-120%' }}
                            animate={{ x: '240%' }}
                            transition={{ duration: 1.1, delay: 0.35 + index * 0.08, ease: 'easeInOut' }}
                            className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                          />
                        </motion.div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  onClick={resetTest}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-6 py-4 text-xs font-black uppercase tracking-widest text-white/60 transition hover:border-primary/40 hover:text-white"
                >
                  <RotateCcw size={15} /> {language === 'ar' ? 'جرّب تاني' : 'Take It Again'}
                </button>
                <Link
                  to="/join"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-4 text-xs font-black uppercase tracking-widest text-white transition hover:brightness-110"
                >
                  {language === 'ar' ? 'كمّل لصفحة الانضمام' : 'Continue to Join Us'} <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-6 flex items-center justify-between gap-4">
                <p
                  dir={language === 'ar' ? 'rtl' : 'ltr'}
                  className={`text-sm font-bold leading-relaxed text-white ${language === 'ar' ? 'text-right' : 'text-left'}`}
                >
                  {language === 'ar'
                    ? PERSONALITY_QUESTIONS[answers.length].promptAr
                    : PERSONALITY_QUESTIONS[answers.length].prompt}
                </p>
                <span className="shrink-0 text-[10px] font-black tracking-widest text-primary">
                  {language === 'ar'
                    ? `${answers.length + 1} من ${PERSONALITY_QUESTIONS.length}`
                    : `${answers.length + 1}/${PERSONALITY_QUESTIONS.length}`}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {PERSONALITY_QUESTIONS[answers.length].options.map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => handleAnswer(option.position)}
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                    className={`rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-sm leading-relaxed text-white/70 transition hover:border-primary/40 hover:bg-primary/10 hover:text-white ${language === 'ar' ? 'text-right' : 'text-left'}`}
                  >
                    {language === 'ar' ? option.translation : option.label}
                  </button>
                ))}
              </div>
              {answers.length > 0 && (
                <button
                  type="button"
                  onClick={resetTest}
                  className="mt-6 text-[10px] font-black uppercase tracking-widest text-white/40 transition hover:text-white"
                >
                  {language === 'ar' ? 'ابدأ من الأول' : 'Start Over'}
                </button>
              )}
            </div>
          )}
        </motion.section>
      </main>
    </div>
  )
}

export default PersonalityTestPage
