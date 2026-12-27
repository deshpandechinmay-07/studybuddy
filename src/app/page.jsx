"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen, CalendarDays, CheckCircle2, Clock3, Heart, Home, LogOut,
  Moon, Plus, Sparkles, Target, Users, Wind, Smile, Menu, X, GraduationCap,
  ClipboardList, MessageCircle, Trash2, Play, Pause, RotateCcw
} from "lucide-react";
import { supabase } from "../lib/supabase/client";

const navStudent = [
  ["Dashboard", Home], ["Study Planner", CalendarDays], ["Focus Timer", Clock3],
  ["Stress Tracker", Heart], ["Relaxation", Wind]
];
const navMentor = [
  ["Dashboard", Home], ["My Students", Users], ["Assign Tasks", ClipboardList],
  ["Progress", Target]
];

function dateLabel() {
  return new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
}

export default function Page() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [roleChoice, setRoleChoice] = useState("student");
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [section, setSection] = useState("Dashboard");
  const [tasks, setTasks] = useState([]);
  const [students, setStudents] = useState([]);
  const [moods, setMoods] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskPriority, setTaskPriority] = useState("Medium");
  const [assignedTo, setAssignedTo] = useState("");
  const [mood, setMood] = useState("Good");
  const [stress, setStress] = useState(3);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);

  const role = profile?.role || session?.user?.user_metadata?.role || "student";
  const nav = role === "mentor" ? navMentor : navStudent;
  const completed = tasks.filter(t => t.completed).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadProfileAndData();
    else { setProfile(null); setTasks([]); setStudents([]); setMoods([]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSeconds(s => {
      if (s <= 1) { setRunning(false); setSessionsDone(n => n + 1); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [running]);

  async function loadProfileAndData() {
    const user = session?.user;
    if (!user || !supabase) return;
    const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    const fallback = { id: user.id, full_name: user.user_metadata?.full_name || user.email, role: user.user_metadata?.role || "student" };
    setProfile(p || fallback);
    const activeRole = p?.role || fallback.role;
    if (activeRole === "mentor") {
      const { data: people } = await supabase.from("profiles").select("*").eq("role", "student").order("full_name");
      setStudents(people || []);
      const { data: assigned } = await supabase.from("tasks").select("*").eq("created_by", user.id).order("created_at", { ascending: false });
      setTasks(assigned || []);
    } else {
      const { data: ownTasks } = await supabase.from("tasks").select("*").eq("student_id", user.id).order("due_date", { ascending: true });
      setTasks(ownTasks || []);
      const { data: checkins } = await supabase.from("mood_checkins").select("*").eq("student_id", user.id).order("created_at", { ascending: false }).limit(7);
      setMoods(checkins || []);
    }
  }

  async function authenticate(e) {
    e.preventDefault(); setMessage("");
    if (!supabase) { setMessage("Add your Supabase URL and anon key to .env.local first."); return; }
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName, role: roleChoice } }
      });
      setMessage(error ? error.message : "Account created. If email confirmation is enabled, verify your email and then log in.");
      if (!error) setMode("login");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setMessage(error ? error.message : "");
    }
    setBusy(false);
  }

  async function signOut() { await supabase?.auth.signOut(); setSection("Dashboard"); }

  async function addTask(e) {
    e.preventDefault();
    if (!taskTitle.trim() || !supabase) return;
    const isMentor = role === "mentor";
    const payload = {
      title: taskTitle.trim(), due_date: taskDue || null, priority: taskPriority,
      completed: false, student_id: isMentor ? assignedTo : session.user.id,
      created_by: session.user.id
    };
    const { data, error } = await supabase.from("tasks").insert(payload).select().single();
    if (error) setMessage(error.message);
    else { setTasks(prev => [...prev, data]); setTaskTitle(""); setTaskDue(""); setMessage("Task added."); }
  }

  async function toggleTask(task) {
    const { data, error } = await supabase.from("tasks").update({ completed: !task.completed }).eq("id", task.id).select().single();
    if (!error) setTasks(prev => prev.map(t => t.id === task.id ? data : t));
  }

  async function deleteTask(id) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (!error) setTasks(prev => prev.filter(t => t.id !== id));
  }

  async function saveMood() {
    const { data, error } = await supabase.from("mood_checkins").insert({
      student_id: session.user.id, mood, stress_level: Number(stress)
    }).select().single();
    if (error) setMessage(error.message);
    else { setMoods(prev => [data, ...prev]); setMessage("Your check-in has been saved."); }
  }

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  if (!session) return (
    <main className="login-shell">
      <div className="login-art">
        <div className="orb orb-one" /><div className="orb orb-two" />
        <div className="brand-mark"><GraduationCap size={30} /></div>
        <p className="eyebrow">STUDENT STRESS & TIME MANAGEMENT</p>
        <h1>Study smarter.<br/>Stay calm.</h1>
        <p className="hero-copy">A smart productivity companion for engineering students.</p>
        <div className="login-pills"><span>SMART PLANNER</span><span>FOCUS TIMER</span><span>WELLNESS</span></div>
        <div className="stack-art"><div/><div/><div/></div>
        <p className="art-footer">STUDY BUDDY · PLAN BETTER. FOCUS DEEPER. FEEL CALMER.</p>
      </div>
      <div className="login-panel">
        <div className="login-card">
          <div className="mini-logo"><GraduationCap size={22}/> <b>Study Buddy</b></div>
          <p className="eyebrow purple">WELCOME BACK</p>
          <h2>{mode === "login" ? "Sign in to your space" : "Create your account"}</h2>
          <p className="muted">Plan your week, focus on what matters and make time to recharge.</p>
          <div className="role-switch">
            <button className={roleChoice === "student" ? "selected" : ""} onClick={() => setRoleChoice("student")}><GraduationCap size={16}/> Student</button>
            <button className={roleChoice === "mentor" ? "selected" : ""} onClick={() => setRoleChoice("mentor")}><Users size={16}/> Mentor</button>
          </div>
          <form onSubmit={authenticate} className="form-stack">
            {mode === "signup" && <label>Full name<input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name"/></label>}
            <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
            <label>Password<input type="password" minLength={6} required value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
            <button className="primary-btn" disabled={busy}>{busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}</button>
          </form>
          {message && <p className="notice">{message}</p>}
          <p className="switch-copy">{mode === "login" ? "New to Study Buddy?" : "Already have an account?"} <button onClick={() => {setMode(mode === "login" ? "signup" : "login");setMessage("");}}>{mode === "login" ? "Create account" : "Login"}</button></p>
          <p className="tiny-note">Your account role is selected when you register. Access is controlled by database permissions.</p>
        </div>
      </div>
    </main>
  );

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="side-brand"><span className="brand-icon"><GraduationCap size={22}/></span><span><b>Study Buddy</b><small>STUDENT PRODUCTIVITY</small></span><button className="close-nav" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
        <p className="side-label">WORKSPACE</p>
        <nav>{nav.map(([name, Icon]) => <button key={name} className={section === name ? "active" : ""} onClick={() => {setSection(name);setMobileOpen(false);}}><Icon size={18}/>{name}</button>)}</nav>
        <div className="side-bottom"><div className="profile-mini"><div className="avatar">{(profile?.full_name || session.user.email)[0]?.toUpperCase()}</div><div><b>{profile?.full_name || "Welcome"}</b><small>{role}</small></div></div><button className="logout" onClick={signOut}><LogOut size={17}/> Sign out</button></div>
      </aside>
      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)}/>}
      <section className="main-area">
        <header className="topbar"><button className="menu-btn" onClick={() => setMobileOpen(true)}><Menu/></button><div><p className="eyebrow purple">{role === "mentor" ? "MENTOR WORKSPACE" : "YOUR PERSONAL SPACE"}</p><h2>{section}</h2></div><div className="top-date"><CalendarDays size={16}/>{dateLabel()}</div></header>
        {message && <div className="toast" onClick={() => setMessage("")}>{message} <X size={14}/></div>}
        {section === "Dashboard" && <div className="content">
          <div className="welcome-banner"><div><p className="eyebrow">STUDY BUDDY</p><h1>{role === "mentor" ? `Welcome, ${profile?.full_name?.split(" ")[0] || "Mentor"}` : `Good day, ${profile?.full_name?.split(" ")[0] || "Student"}!`}</h1><p>{role === "mentor" ? "Support your students with clear goals and steady progress." : "A little progress each day adds up to big results."}</p></div><div className="banner-icon"><GraduationCap size={62}/></div></div>
          <div className="stats-grid">
            {(role === "mentor" ? [["Students", students.length, Users],["Tasks assigned", tasks.length, ClipboardList],["Completed", completed, CheckCircle2],["Completion", `${progress}%`, Target]] : [["Tasks planned", tasks.length, BookOpen],["Completed", completed, CheckCircle2],["Study sessions", sessionsDone, Clock3],["Progress", `${progress}%`, Target]]).map(([label,value,Icon]) => <div className="stat-card" key={label}><span className="stat-icon"><Icon size={19}/></span><p>{label}</p><strong>{value}</strong></div>)}
          </div>
          <div className="two-col">
            <div className="panel"><div className="panel-head"><div><p className="eyebrow purple">YOUR PRIORITIES</p><h3>{role === "mentor" ? "Recently assigned tasks" : "Today's tasks"}</h3></div><button className="text-btn" onClick={() => setSection(role === "mentor" ? "Assign Tasks" : "Study Planner")}>View all</button></div><TaskList tasks={tasks.slice(0,5)} onToggle={toggleTask} onDelete={deleteTask}/></div>
            <div className="panel focus-card"><span className="round-icon"><Clock3/></span><p className="eyebrow purple">FOCUS TIME</p><h3>Make space for deep work</h3><p className="muted">Try one 25-minute session, then take a short break.</p><div className="mini-timer">{clock}</div><button className="primary-btn" onClick={() => setSection("Focus Timer")}>Start focusing <Play size={15}/></button></div>
          </div>
        </div>}
        {(section === "Study Planner" || section === "Assign Tasks") && <div className="content">
          <div className="section-intro"><p className="eyebrow purple">{role === "mentor" ? "GUIDE & SUPPORT" : "PLAN YOUR WEEK"}</p><h1>{role === "mentor" ? "Assign a task" : "Make your time count."}</h1><p className="muted">{role === "mentor" ? "Give students clear, manageable next steps." : "Capture deadlines, set priorities and turn a busy week into a clear plan."}</p></div>
          <div className="panel"><h3>{role === "mentor" ? "New student task" : "Add a study task"}</h3><form className="task-form" onSubmit={addTask}>
            {role === "mentor" && <label>Assign to<select required value={assignedTo} onChange={e => setAssignedTo(e.target.value)}><option value="">Choose a student</option>{students.map(s => <option value={s.id} key={s.id}>{s.full_name || s.email}</option>)}</select></label>}
            <label>Task title<input required value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="e.g. Revise Data Structures"/></label>
            <label>Due date<input type="date" value={taskDue} onChange={e => setTaskDue(e.target.value)}/></label>
            <label>Priority<select value={taskPriority} onChange={e => setTaskPriority(e.target.value)}><option>High</option><option>Medium</option><option>Low</option></select></label>
            <button className="primary-btn"><Plus size={16}/> Add task</button>
          </form></div>
          <div className="panel"><div className="panel-head"><h3>{role === "mentor" ? "Assigned tasks" : "Your task list"}</h3><span className="count-pill">{tasks.length} tasks</span></div><TaskList tasks={tasks} onToggle={toggleTask} onDelete={deleteTask}/></div>
        </div>}
        {section === "Focus Timer" && <div className="content narrow"><div className="section-intro"><p className="eyebrow purple">FOCUS & CONSISTENCY</p><h1>One thing at a time.</h1><p className="muted">Work in focused sessions with short breaks.</p></div><div className="panel timer-panel"><p className="eyebrow purple">POMODORO SESSION</p><div className="timer-ring"><div><strong>{clock}</strong><span>{seconds === 0 ? "Session complete" : running ? "Stay focused" : "Ready when you are"}</span></div></div><div className="timer-actions"><button className="primary-btn" onClick={() => {if(seconds===0)setSeconds(25*60);setRunning(!running);}}>{running ? <Pause size={17}/> : <Play size={17}/>} {running ? "Pause" : "Start session"}</button><button className="secondary-btn" onClick={() => {setRunning(false);setSeconds(25*60);}}><RotateCcw size={16}/> Reset</button></div><p className="muted">Completed sessions: <b>{sessionsDone}</b> · Suggested cycle: 25 min focus / 5 min break</p></div></div>}
        {section === "Stress Tracker" && <div className="content narrow"><div className="section-intro"><p className="eyebrow purple">PAUSE & REFLECT</p><h1>How are you feeling today?</h1><p className="muted">A quick check-in can help you notice patterns and make room for breaks.</p></div><div className="panel"><h3>Choose your mood</h3><div className="mood-options">{["Great","Good","Okay","Low","Stressed"].map((m,i)=><button className={mood===m?"mood-selected":""} onClick={()=>setMood(m)} key={m}><span>{["😊","🙂","😐","😔","😣"][i]}</span>{m}</button>)}</div><label className="range-label">Stress level <b>{stress}/5</b></label><input className="range" type="range" min="1" max="5" value={stress} onChange={e=>setStress(e.target.value)}/><button className="primary-btn full" onClick={saveMood}>Save check-in</button></div><div className="panel"><h3>Recent check-ins</h3>{moods.length ? moods.map(m=><div className="history-row" key={m.id}><span>{m.mood}</span><span>Stress {m.stress_level}/5</span><small>{new Date(m.created_at).toLocaleDateString()}</small></div>) : <p className="muted">Your mood history will appear here.</p>}</div></div>}
        {section === "Relaxation" && <div className="content narrow"><div className="section-intro"><p className="eyebrow purple">RECHARGE</p><h1>Take a mindful break.</h1><p className="muted">Productivity also means knowing when to pause.</p></div><div className="relax-grid"><div className="panel relax-card"><Wind size={28}/><h3>Box breathing</h3><p className="muted">Breathe in for 4, hold for 4, breathe out for 4, hold for 4. Repeat gently.</p></div><div className="panel relax-card"><Heart size={28}/><h3>Stretch break</h3><p className="muted">Stand up, roll your shoulders and stretch your neck gently for a minute.</p></div><div className="panel relax-card"><Sparkles size={28}/><h3>A small reminder</h3><p className="muted">You do not have to finish everything at once. Choose your next manageable step.</p></div></div></div>}
        {section === "My Students" && <div className="content"><div className="section-intro"><p className="eyebrow purple">MENTOR SPACE</p><h1>Your students</h1><p className="muted">Students who have registered with the Student role.</p></div><div className="student-grid">{students.map(s=><div className="panel student-card" key={s.id}><div className="avatar large">{(s.full_name||s.email||"S")[0].toUpperCase()}</div><h3>{s.full_name||"Student"}</h3><p className="muted">{s.email}</p><button className="secondary-btn" onClick={()=>{setAssignedTo(s.id);setSection("Assign Tasks");}}>Assign a task</button></div>)}</div>{!students.length&&<div className="panel empty">No students have registered yet.</div>}</div>}
        {section === "Progress" && <div className="content"><div className="section-intro"><p className="eyebrow purple">STUDENT PROGRESS</p><h1>Task completion overview</h1></div><div className="panel"><div className="progress-line"><span>Tasks completed</span><b>{completed}/{tasks.length} · {progress}%</b></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div><TaskList tasks={tasks} onToggle={toggleTask} onDelete={deleteTask}/></div></div>}
        <footer className="footer">STUDY BUDDY <span>•</span> PLAN BETTER. FOCUS DEEPER. FEEL CALMER.</footer>
      </section>
    </main>
  );
}

function TaskList({ tasks, onToggle, onDelete }) {
  if (!tasks.length) return <div className="empty"><BookOpen size={25}/><p>No tasks yet. Add your first task to get started.</p></div>;
  return <div className="task-list">{tasks.map(t=><div className={`task-row ${t.completed?"done":""}`} key={t.id}><button className="check-task" onClick={()=>onToggle(t)}><CheckCircle2 size={19}/></button><div className="task-main"><b>{t.title}</b><small>{t.due_date ? `Due ${new Date(t.due_date+"T00:00:00").toLocaleDateString()}` : "No due date"}</small></div><span className={`priority ${String(t.priority||"medium").toLowerCase()}`}>{t.priority||"Medium"}</span><button className="icon-btn" onClick={()=>onDelete(t.id)} aria-label="Delete task"><Trash2 size={16}/></button></div>)}</div>;
}
