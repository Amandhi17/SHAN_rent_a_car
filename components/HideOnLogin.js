'use client';
import { usePathname } from 'next/navigation';

// The admin area (login + panel) has its own full-screen layout: hide the site header and footer there.
export default function HideOnLogin({ children }) {
  return usePathname().startsWith('/admin') ? null : children;
}
