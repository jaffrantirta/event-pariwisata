"use client";

/** Tombol di dalam <form action={serverAction}> dengan konfirmasi sebelum submit */
export function ConfirmButton({ message, children, className = "btn-danger" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
