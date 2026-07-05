import { useState } from "react";
import { IconUsers } from "./icons.js";
import "./NicknamePrompt.css";

export function NicknamePrompt({ onSubmit }: { onSubmit: (name: string) => void }) {
  const [name, setName] = useState("");

  return (
    <form
      className="nickname-form fade-in"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (trimmed) onSubmit(trimmed);
      }}
    >
      <div className="nickname-form__icon">
        <IconUsers size={28} />
      </div>
      <h2>ようこそ</h2>
      <p>ニックネームを入力してクイズに参加しましょう</p>
      <input
        id="nickname"
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={20}
        placeholder="例: たろう"
        autoFocus
      />
      <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={!name.trim()}>
        参加する
      </button>
    </form>
  );
}
