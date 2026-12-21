import { useEffect, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { me, toasts, updateNotice } from '../state.ts';
import { api } from '../api.ts';
import { route, navigate, segments } from '../lib/router.ts';
import { battle, battlePlaying } from '../lib/battle.ts';

const MenuIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
const CloseIcon = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>;

/** 풀이 화면은 자기 띠(← 돌아가기 · 진행 막대)를 그리므로 전역 메뉴 띠를 숨긴다 */
const PLAY_ROUTES = new Set(['q', 'review']);

export function Layout({ children }: { children: ComponentChildren }) {
  const [open, setOpen] = useState(false);
  const user = me.value;
  const path = route.value.path;
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const isOn = (href: string) => href === '/' ? !['battle', 'leaderboard', 'upload', 'uploads', 'my', 'settings', 'admin'].includes(segments(path)[0] ?? '') : (path === href || path.startsWith(href + '/'));
  const items: [string, string][] = [
    ['/', '홈'], ['/battle', '대결'], ['/leaderboard', '리더보드'], ['/upload', '업로드'], ['/uploads/review', '검수 대기'],
    ['/my/uploads', '내 제출'], ['/my/reports', '내 신고'], ['/settings', '설정'],
    ...(user?.role === 'admin' ? [['/admin', '관리자'] as [string, string]] : []),
  ];
  const logout = async () => { try { await api.logout(); } catch { /* 무시 */ } me.value = null; navigate('/login'); };
  // 대결 경기 화면(문항 · 정답 공개)도 자기 띠를 그린다
  const hideBar = !!user && (PLAY_ROUTES.has(segments(path)[0] ?? '') || (segments(path)[0] === 'battle' && segments(path)[2] === 'watch') || (segments(path)[0] === 'battle' && !!segments(path)[1] && battlePlaying(battle.value)));
  return (
    <>
      {!hideBar && (
        <header class="topbar">
          <div class="topbar-in">
            <a class="brand" href="/">문제 실행기</a>
            {user && <>
              <nav class="navtabs">{items.map(([h, l]) => <a key={h} href={h} class={isOn(h) ? 'on' : ''}>{l}{h === '/battle' && <span class="new">새</span>}</a>)}</nav>
              <span class="who">{user.nickname}</span>
              <a class="logout" href="#" onClick={(e) => { e.preventDefault(); void logout(); }}>로그아웃</a>
              <button class="menu-btn" aria-label="메뉴 열기" aria-expanded={open} onClick={() => setOpen(true)}><MenuIcon /></button>
            </>}
          </div>
        </header>
      )}
      {user && open && (
        <div class="menu-sheet" role="dialog" aria-label="메뉴">
          <div class="head"><a class="brand" href="/">문제 실행기</a><button class="menu-btn" aria-label="메뉴 닫기" onClick={() => setOpen(false)}><CloseIcon /></button></div>
          <nav>
            {items.map(([h, l], i) => (
              <a key={h} href={h} class={isOn(h) ? 'on' : ''}><span class="n">{String(i + 1).padStart(2, '0')}</span><span class="t">{l}{h === '/battle' && <span class="new">새</span>}</span></a>
            ))}
          </nav>
          <div class="foot">
            <span><b>{user.nickname}</b> <span class="m" style={{ color: '#707070', fontSize: 12 }}>{user.username}</span></span>
            <a href="#" onClick={(e) => { e.preventDefault(); void logout(); }}>로그아웃</a>
          </div>
        </div>
      )}
      {updateNotice.value && (
        <div class="update-bar">
          {updateNotice.value} 새로고침하면 반영됩니다.
          <button onClick={() => location.reload()}>새로고침</button>
          <button class="ghost" onClick={() => { updateNotice.value = null; }}>나중에</button>
        </div>
      )}
      <main>{children}</main>
      <div class="toasts">{toasts.value.map((t) => <div key={t.id} class={'toast ' + t.tone}>{t.text}</div>)}</div>
    </>
  );
}
