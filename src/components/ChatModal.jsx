import React, { useState } from 'react';
import { X, MessageCircle, Send } from 'lucide-react';
import { sanitizeText } from '../utils/security.js';

const QUICK_REPLIES = [
  'Apakah barang ini masih ready?',
  'Bisa kirim hari ini?',
  'Garansinya berlaku berapa lama?',
];

export default function ChatModal({ open, rooms, activeRoom, onSelectRoom, onSendMessage, onClose }) {
  const [text, setText] = useState('');

  if (!open) return null;

  const currentMessages = rooms[activeRoom] || [];

  const handleSend = (e) => {
    e.preventDefault();
    const clean = sanitizeText(text, 400);
    if (!clean) return;
    onSendMessage(activeRoom, clean);
    setText('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3><MessageCircle size={18} color="var(--accent)" /> Kotak Pesan Aman</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </div>
        <div className="modal-body">
          <div className="chat-layout">
            <div className="chat-rooms">
              {Object.keys(rooms).map((room) => (
                <button
                  key={room}
                  className={`chat-room-btn ${room === activeRoom ? 'active' : ''}`}
                  onClick={() => onSelectRoom(room)}
                >
                  {room}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong style={{ fontSize: 13.5, borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>{activeRoom}</strong>
              <div className="chat-messages">
                {currentMessages.map((m) => (
                  <div key={m.id} className={`chat-bubble ${m.from === 'me' ? 'me' : 'them'}`}>
                    <div>{m.text}</div>
                    <div style={{ fontSize: 10, opacity: 0.72, marginTop: 3 }}>{m.time}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {QUICK_REPLIES.map((qr) => (
                  <button key={qr} className="pill" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => onSendMessage(activeRoom, qr)}>
                    {qr}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-ctrl"
                  placeholder="Tulis pesan (jangan pernah bagikan OTP/PIN)..."
                  maxLength={400}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <button type="submit" className="btn-primary btn-sm"><Send size={14} /></button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
