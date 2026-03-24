const Attendance = require('../models/Attendance');
const Mark = require('../models/Mark');
const Timetable = require('../models/Timetable');
const Fee = require('../models/Fee');
const Assignment = require('../models/Assignment');

const DATA_INTENTS = new Set([
  'attendance',
  'marks',
  'timetable',
  'exams',
  'fees',
  'assignments',
]);

/**
 * Loads live ERP data for chat context (students get full academic snapshot).
 */
async function buildContextForUser(user) {
  if (!user) return {};

  if (user.role === 'student') {
    const studentId = user._id;
    const [attendance, marks, fees, tt] = await Promise.all([
      Attendance.find({ studentId }),
      Mark.find({ studentId }),
      Fee.find({ studentId }),
      user.course && user.year
        ? Timetable.findOne({ course: user.course, year: user.year })
        : null,
    ]);
    const present = attendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    const total = attendance.length;
    return {
      role: user.role,
      name: user.name,
      course: user.course,
      year: user.year,
      attendanceSummary: total
        ? `${present} present/late out of ${total} records`
        : 'No attendance records yet',
      attendanceDetail: attendance
        .slice(-12)
        .map((a) => {
          const d = a.date ? new Date(a.date).toISOString().slice(0, 10) : '?';
          return `${a.subject} ${d}: ${a.status}`;
        }),
      marksList: marks.map((m) => `${m.subject}: ${m.marks}/${m.maxMarks}`),
      feesList: fees.map((f) => `${f.description || 'Fee'}: ${f.status} (₹${f.amount})`),
      timetableSlots: tt?.entries?.length ? tt.entries : [],
    };
  }

  if (user.role === 'faculty') {
    return {
      role: user.role,
      name: user.name,
      subjects: user.subjects || [],
      hint: 'Use the Faculty tools on the dashboard to mark attendance, upload marks, and the Notes page to share materials.',
    };
  }

  if (user.role === 'admin') {
    return {
      role: user.role,
      name: user.name,
      hint: 'Use the Admin page to manage users, timetable, fees, and run reports from the Analytics card.',
    };
  }

  return { role: user.role, name: user.name };
}

function matchIntent(text) {
  const t = text.toLowerCase();
  if (/attend|present|absent/.test(t)) return 'attendance';
  if (/mark|score|grade|result/.test(t)) return 'marks';
  if (/time ?table|schedule|class/.test(t)) return 'timetable';
  if (/exam|test|midterm|final/.test(t)) return 'exams';
  if (/fee|payment|dues/.test(t)) return 'fees';
  if (/assign|homework|deadline/.test(t)) return 'assignments';
  return 'general';
}

function ruleBasedReply(intent, ctx, rawQuestion) {
  switch (intent) {
    case 'attendance':
      if (ctx.role === 'student' && ctx.attendanceSummary) {
        let body = `Hi ${ctx.name}! ${ctx.attendanceSummary}.`;
        if (ctx.attendanceDetail?.length) {
          body += `\nRecent:\n${ctx.attendanceDetail.join('\n')}`;
        }
        return body;
      }
      if (ctx.role === 'faculty') {
        return `${ctx.name}, mark attendance from your Faculty tools on the dashboard (pick student, subject, date).`;
      }
      return 'Attendance summaries are available to students on the dashboard. Faculty can mark attendance from Faculty tools.';
    case 'marks':
      if (ctx.role === 'student' && ctx.marksList?.length) {
        return `Your marks:\n${ctx.marksList.join('\n')}`;
      }
      if (ctx.role === 'faculty') {
        return 'Upload marks from Faculty tools → Upload marks tab.';
      }
      return ctx.role === 'student'
        ? 'No marks uploaded yet. Faculty will publish them in the Marks module.'
        : 'Marks are managed under Faculty tools for your assigned subjects.';
    case 'timetable':
      if (ctx.role === 'student' && ctx.timetableSlots?.length) {
        const lines = ctx.timetableSlots.map(
          (e) => `${e.day} ${e.slot}: ${e.subject}${e.room ? ` @ ${e.room}` : ''}`
        );
        return `Your timetable:\n${lines.join('\n')}`;
      }
      return 'No timetable found for your course/year. Ask admin to publish one (Admin → Timetable).';
    case 'exams':
      return 'Exam schedules appear in Notifications and Holidays & calendar on the dashboard.';
    case 'fees':
      if (ctx.role === 'student' && ctx.feesList?.length) return `Fee status:\n${ctx.feesList.join('\n')}`;
      return ctx.role === 'student'
        ? 'No fee records. Contact the accounts office if you expect an entry.'
        : 'Fee records are visible to students on their dashboard.';
    case 'assignments':
      return 'Open the Assignments card on the dashboard for due dates.';
    default:
      return null;
  }
}

async function callHuggingFace(prompt) {
  const key = process.env.HUGGINGFACE_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(
      'https://api-inference.huggingface.co/models/google/flan-t5-small',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: prompt }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data[0]?.generated_text) return data[0].generated_text;
    if (data.generated_text) return data.generated_text;
    return null;
  } catch {
    return null;
  }
}

function generalFallback(ctx, rawQuestion) {
  if (ctx.hint) {
    return `${ctx.hint}\n\nYour question: "${rawQuestion.slice(0, 200)}"`;
  }
  return `I'm the campus ERP assistant. Ask about attendance, marks, timetable, fees, or assignments. You said: "${rawQuestion.slice(0, 120)}"`;
}

/**
 * Data intents → fresh DB-backed answers. General → Hugging Face (if configured) → fallback text.
 */
async function answerChat(message, user) {
  const ctx = await buildContextForUser(user);
  const intent = matchIntent(message);

  if (DATA_INTENTS.has(intent)) {
    const reply = ruleBasedReply(intent, ctx, message);
    if (reply) return { reply, intent, source: 'erp' };
  }

  const direct = ruleBasedReply(intent, ctx, message);
  if (direct) return { reply: direct, intent, source: 'erp' };

  const hfPrompt = `You are a helpful college ERP assistant. User (${ctx.role || 'user'}): ${message}. Reply in 2 short sentences.`;
  const hf = await callHuggingFace(hfPrompt);
  if (hf && hf.trim().length > 5) {
    return { reply: hf.trim(), intent: 'general', source: 'ai' };
  }

  return {
    reply: generalFallback(ctx, message),
    intent: 'general',
    source: 'fallback',
  };
}

module.exports = { answerChat, buildContextForUser, matchIntent };
