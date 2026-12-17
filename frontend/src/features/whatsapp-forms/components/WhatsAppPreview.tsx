import { useState } from 'react';
import {
  Box, Typography, TextField, Select, MenuItem, Checkbox,
  FormControlLabel, Radio, RadioGroup, Button, ToggleButtonGroup, ToggleButton,
} from '@mui/material';
import { FormField } from '../../../api/waforms.service';

interface WhatsAppPreviewProps {
  formName: string;
  formDescription: string;
  fields: FormField[];
}

const WA_HEADER = '#075e54';
const WA_BUBBLE_IN = '#ffffff';
const WA_CHAT_BG = '#e5ddd5';

const WhatsAppPreview = ({ formName, formDescription, fields }: WhatsAppPreviewProps) => {
  const [view, setView] = useState<'chat' | 'form'>('chat');
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Title + view toggle */}
      <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: '#25D366' }} />
          <Typography fontWeight={700} sx={{ fontSize: 15 }}>Live Preview</Typography>
        </Box>
        <ToggleButtonGroup
          size="small" exclusive value={view}
          onChange={(_, v) => v && setView(v)}
          sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontSize: 11, px: 1.25, py: 0.25, border: '1px solid', borderColor: 'divider', color: 'text.secondary' },
                '& .Mui-selected': { bgcolor: '#25D366 !important', color: '#fff !important' } }}
        >
          <ToggleButton value="chat">Chat</ToggleButton>
          <ToggleButton value="form">Form</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Phone frame */}
      <Box sx={{
        width: 300, height: 600,
        bgcolor: '#111', borderRadius: '30px', p: '10px',
        boxShadow: '0 18px 45px rgba(0,0,0,0.35)', position: 'relative', flexShrink: 0,
      }}>
        {/* Notch */}
        <Box sx={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', width: 110, height: 22, bgcolor: '#111', borderRadius: '0 0 14px 14px', zIndex: 5 }} />

        {/* Screen */}
        <Box sx={{ width: '100%', height: '100%', borderRadius: '22px', overflow: 'hidden', display: 'flex', flexDirection: 'column', bgcolor: WA_CHAT_BG }}>
          {/* WA top bar */}
          <Box sx={{ bgcolor: WA_HEADER, px: 1.5, pt: 3.5, pb: 1.25, display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 15 }}>W</Box>
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ color: '#fff', fontSize: 13.5, fontWeight: 600, lineHeight: 1.2 }}>WhatsCRM Business</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.8)', fontSize: 10.5 }}>online</Typography>
            </Box>
          </Box>

          {/* ── CHAT VIEW ── */}
          {view === 'chat' && (
            <Box sx={{
              flex: 1, p: 1.5, overflowY: 'auto',
              backgroundImage: 'url("data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><circle cx=%2220%22 cy=%2220%22 r=%221%22 fill=%22%23d3ccc0%22/></svg>")',
              display: 'flex', flexDirection: 'column',
              '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.2)', borderRadius: 2 },
            }}>
              {/* Intro text bubble */}
              <Box sx={{ alignSelf: 'flex-start', maxWidth: '85%', bgcolor: WA_BUBBLE_IN, borderRadius: '0 8px 8px 8px', px: 1.5, py: 1, mb: 1, boxShadow: '0 1px 1px rgba(0,0,0,0.15)' }}>
                <Typography sx={{ fontSize: 12.5, color: '#111' }}>
                  {formDescription || 'Hi! Please click below to fill out our form.'}
                </Typography>
                <Typography sx={{ fontSize: 9.5, color: '#8696a0', textAlign: 'right', mt: 0.25 }}>{now}</Typography>
              </Box>

              {/* Flow card bubble */}
              <Box sx={{ alignSelf: 'flex-start', width: '90%', bgcolor: WA_BUBBLE_IN, borderRadius: '8px', overflow: 'hidden', boxShadow: '0 1px 1px rgba(0,0,0,0.15)' }}>
                <Box sx={{ p: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Box sx={{ width: 34, height: 34, borderRadius: 1.25, bgcolor: '#e7f7f2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📋</Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13, fontWeight: 600, color: '#111' }} noWrap>{formName || 'Untitled Form'}</Typography>
                      <Typography sx={{ fontSize: 11, color: '#8696a0' }}>{fields.length} question{fields.length !== 1 ? 's' : ''}</Typography>
                    </Box>
                  </Box>
                  <Typography sx={{ fontSize: 11.5, color: '#54656f', mb: 1.25 }}>
                    Tap the button below to open the form and share your details securely.
                  </Typography>
                </Box>
                <Box sx={{ borderTop: '1px solid #eef0f1' }}>
                  <Button fullWidth onClick={() => setView('form')}
                    sx={{ textTransform: 'none', color: '#00a5f4', fontWeight: 600, fontSize: 13, py: 1, borderRadius: 0 }}>
                    ↗ Preview Flow
                  </Button>
                </Box>
              </Box>
              <Typography sx={{ fontSize: 9.5, color: '#667781', alignSelf: 'flex-start', ml: 0.5, mt: 0.25 }}>{now}</Typography>
            </Box>
          )}

          {/* ── FORM VIEW (WhatsApp Flow screen) ── */}
          {view === 'form' && (
            <Box sx={{ flex: 1, bgcolor: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              {/* Flow header */}
              <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #eef0f1', display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box onClick={() => setView('chat')} sx={{ cursor: 'pointer', fontSize: 18, color: '#54656f', lineHeight: 1 }}>‹</Box>
                <Typography sx={{ fontSize: 14, fontWeight: 600, color: '#111', flex: 1 }} noWrap>
                  {formName || 'Form'}
                </Typography>
              </Box>

              {/* Fields scroll */}
              <Box sx={{ flex: 1, overflowY: 'auto', px: 2, py: 2, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#ddd', borderRadius: 2 } }}>
                {formDescription && (
                  <Typography sx={{ fontSize: 12, color: '#54656f', mb: 2 }}>{formDescription}</Typography>
                )}

                {fields.length === 0 ? (
                  <Box sx={{ textAlign: 'center', py: 6, color: '#9ca3af' }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 500 }}>No fields yet</Typography>
                    <Typography sx={{ fontSize: 11 }}>Add fields to preview the form</Typography>
                  </Box>
                ) : (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {fields.map((f, i) => (
                      <Box key={i}>
                        <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#111', mb: 0.75 }}>
                          {f.label}{f.required && <span style={{ color: '#e53935' }}> *</span>}
                        </Typography>

                        {f.type === 'TextInput' && (
                          <TextField fullWidth size="small" disabled type={f.inputType === 'number' ? 'number' : 'text'}
                            placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                            sx={{ '& .MuiOutlinedInput-root': { fontSize: 12.5, bgcolor: '#f7f8fa' }, '& .Mui-disabled': { WebkitTextFillColor: '#9ca3af' } }} />
                        )}
                        {f.type === 'TextArea' && (
                          <TextField fullWidth size="small" multiline rows={2} disabled
                            placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}`}
                            sx={{ '& .MuiOutlinedInput-root': { fontSize: 12.5, bgcolor: '#f7f8fa' } }} />
                        )}
                        {f.type === 'Dropdown' && (
                          <Select fullWidth size="small" displayEmpty disabled value=""
                            sx={{ fontSize: 12.5, bgcolor: '#f7f8fa' }}>
                            <MenuItem value=""><em>Select an option</em></MenuItem>
                            {(f.options || []).map((o, x) => <MenuItem key={x} value={o}>{o}</MenuItem>)}
                          </Select>
                        )}
                        {f.type === 'RadioButtonsGroup' && (
                          <RadioGroup sx={{ pl: 0.5 }}>
                            {(f.options || []).map((o, x) => (
                              <FormControlLabel key={x} value={o} disabled
                                control={<Radio size="small" sx={{ py: 0.25 }} />}
                                label={<Typography sx={{ fontSize: 12.5, color: '#374151' }}>{o}</Typography>} />
                            ))}
                          </RadioGroup>
                        )}
                        {f.type === 'CheckboxGroup' && (
                          <Box sx={{ pl: 0.5 }}>
                            {(f.options || []).map((o, x) => (
                              <FormControlLabel key={x} disabled
                                control={<Checkbox size="small" sx={{ py: 0.25 }} />}
                                label={<Typography sx={{ fontSize: 12.5, color: '#374151' }}>{o}</Typography>} />
                            ))}
                          </Box>
                        )}
                        {f.type === 'DatePicker' && (
                          <TextField fullWidth size="small" type="date" disabled
                            sx={{ '& .MuiOutlinedInput-root': { fontSize: 12.5, bgcolor: '#f7f8fa' } }} />
                        )}
                      </Box>
                    ))}
                  </Box>
                )}
              </Box>

              {/* Submit footer */}
              <Box sx={{ p: 1.5, borderTop: '1px solid #eef0f1' }}>
                <Button fullWidth disabled={fields.length === 0}
                  sx={{ bgcolor: WA_HEADER, color: '#fff', textTransform: 'none', fontWeight: 600, fontSize: 13, py: 1, borderRadius: 2,
                    '&:hover': { bgcolor: '#064a42' }, '&.Mui-disabled': { bgcolor: '#c5d3d0', color: '#fff' } }}>
                  Submit
                </Button>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 1.5, textAlign: 'center' }}>
        {view === 'chat' ? 'This is how the form message appears in chat' : 'This is the form users fill out'}
      </Typography>
    </Box>
  );
};

export default WhatsAppPreview;
