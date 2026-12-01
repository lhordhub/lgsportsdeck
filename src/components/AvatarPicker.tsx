import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ImageUp, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/useAuth'
import Avatar from './Avatar'
import { avatarPresets } from './avatarList'

type Choice =
  | { kind: 'preset'; id: string }
  | { kind: 'upload'; blob: Blob; ext: string }
  | { kind: 'none' }

interface AvatarPickerProps {
  onClose: () => void
}

async function toSquareBlob(file: File) {
  if (file.type === 'image/gif') {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('A GIF must be 2 MB or smaller')
    }
    return { blob: file as Blob, ext: 'gif' }
  }

  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const size = Math.min(side, 400)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not process the image')

  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  )
  bitmap.close()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', 0.9),
  )
  if (!blob) throw new Error('Could not process the image')

  const ext =
    blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg'
  return { blob, ext }
}

export default function AvatarPicker({ onClose }: AvatarPickerProps) {
  const { profile, refreshProfile } = useAuth()
  const [choice, setChoice] = useState<Choice | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    },
    [previewUrl],
  )

  if (!profile) return null

  const displayName = profile.full_name ?? profile.username
  const currentAvatar = profile.avatar

  const effectivePreset =
    choice?.kind === 'preset'
      ? choice.id
      : choice === null && currentAvatar?.startsWith('preset:')
        ? currentAvatar.slice(7)
        : null

  function choosePreset(id: string) {
    setError(null)
    setPreviewUrl(null)
    setChoice({ kind: 'preset', id })
  }

  function chooseNone() {
    setError(null)
    setPreviewUrl(null)
    setChoice({ kind: 'none' })
  }

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setError(null)
    if (file.size > 15 * 1024 * 1024) {
      setError('Please choose an image smaller than 15 MB')
      return
    }

    setProcessing(true)
    try {
      const { blob, ext } = await toSquareBlob(file)
      setPreviewUrl(URL.createObjectURL(blob))
      setChoice({ kind: 'upload', blob, ext })
    } catch (err) {
      setError(
        err instanceof Error && err.message.startsWith('A GIF')
          ? err.message
          : 'Could not read this image. Try a PNG, JPG, or WEBP file.',
      )
    }
    setProcessing(false)
  }

  async function handleSave() {
    if (!choice || !profile) return
    setError(null)
    setSaving(true)

    const userId = profile.id
    let next: string | null = null
    let newPath: string | null = null

    if (choice.kind === 'preset') {
      next = `preset:${choice.id}`
    } else if (choice.kind === 'upload') {
      newPath = `${userId}/${Date.now()}.${choice.ext}`
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(newPath, choice.blob, { contentType: choice.blob.type })
      if (uploadError) {
        setError(uploadError.message)
        setSaving(false)
        return
      }
      next = `upload:${newPath}`
    }

    const { error: updateError } = await supabase
      .from('profiles')
      .update({ avatar: next })
      .eq('id', userId)

    if (updateError) {
      if (newPath) await supabase.storage.from('avatars').remove([newPath])
      setError(updateError.message)
      setSaving(false)
      return
    }

    if (currentAvatar?.startsWith('upload:') && currentAvatar !== next) {
      await supabase.storage.from('avatars').remove([currentAvatar.slice(7)])
    }

    await refreshProfile()
    setSaving(false)
    onClose()
  }

  let preview
  if (choice?.kind === 'upload' && previewUrl) {
    preview = (
      <img src={previewUrl} alt="" className="h-full w-full object-cover" />
    )
  } else {
    const value =
      choice === null
        ? currentAvatar
        : choice.kind === 'preset'
          ? `preset:${choice.id}`
          : null
    preview = (
      <Avatar
        value={value}
        name={displayName}
        className="h-full w-full"
        textClassName="text-4xl"
      />
    )
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-navy-900/60 px-4 py-6">
      <div className="max-h-full w-full max-w-lg animate-fade-up overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-900">Change avatar</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-navy-800"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex justify-center">
          <span className="relative flex h-32 w-32 items-center justify-center">
            <span className="logo-ring animate-ring absolute -inset-1 rounded-full opacity-70 blur-md" />
            <span className="logo-ring animate-ring absolute inset-0 rounded-full" />
            <span className="absolute inset-1 overflow-hidden rounded-full bg-white">
              {preview}
            </span>
          </span>
        </div>

        <p className="mt-6 text-sm font-semibold text-navy-900">
          Choose an animated avatar
        </p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {avatarPresets.map((preset) => {
            const selected = effectivePreset === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => choosePreset(preset.id)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl p-2 transition ${
                  selected
                    ? 'bg-orange-500/10 ring-4 ring-orange-500/20'
                    : 'hover:bg-cream-100'
                }`}
              >
                <Avatar
                  value={`preset:${preset.id}`}
                  name={preset.label}
                  className="h-14 w-14 sm:h-16 sm:w-16"
                />
                <span className="text-center text-[11px] font-semibold leading-tight text-navy-800">
                  {preset.label}
                </span>
              </button>
            )
          })}
        </div>

        <p className="mt-6 text-sm font-semibold text-navy-900">
          Or use a picture from your gallery
        </p>
        <label className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-orange-500/50 bg-cream-50 py-4 font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-100">
          <ImageUp className="h-5 w-5 text-orange-500" />
          {processing
            ? 'Preparing picture...'
            : choice?.kind === 'upload'
              ? 'Choose a different picture'
              : 'Upload from gallery'}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFile}
            disabled={processing || saving}
            className="hidden"
          />
        </label>
        <p className="mt-2 text-xs text-slate-400">
          PNG, JPG, WEBP, or GIF. Photos are cropped to a circle from the center.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {currentAvatar && (
            <button
              type="button"
              onClick={chooseNone}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </button>
          )}
          <div className="ml-auto flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-navy-800 transition hover:bg-cream-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!choice || saving || processing}
              className="bg-brand-gradient shadow-glow rounded-xl px-6 py-3 font-display font-bold text-navy-900 transition hover:brightness-105 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save avatar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}