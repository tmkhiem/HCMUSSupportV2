import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { UpdateDecorationRequest } from '../../api/generated-client'
import { decorationClient } from '../../api/clients'
import AcrylicCard from '../../ui/AcrylicCard'
import PageHeader from '../../ui/PageHeader'
import PageState from '../../ui/PageState'
import PngIcon from '../../ui/PngIcon'
import SectionLabel from '../../ui/SectionLabel'
import { errorMessage } from '../../ui/errorMessage'
import { manifestQuery, pickTheme, siteModeQuery } from '../../ui/decorations'
import type { DecorationTheme } from '../../ui/decorations'
import { decorationUrl } from '../../ui/decorations/seasonalTheme'

/** `11-10` → `10/11`; `2027-01-27` → `27/01/2027`. */
function formatWindowDate(value: string): string {
  const parts = value.split('-')
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : `${parts[1]}/${parts[0]}`
}

const windowLabel = (t: DecorationTheme) => `${formatWindowDate(t.window.from)} – ${formatWindowDate(t.window.to)}`

interface OptionCardProps {
  selected: boolean
  onSelect: () => void
  title: string
  text: ReactNode
  preview?: ReactNode
  index: number
}

function OptionCard({ selected, onSelect, title, text, preview, index }: OptionCardProps) {
  return (
    <AcrylicCard
      index={index}
      onClick={onSelect}
      role="radio"
      aria-checked={selected}
      aria-label={title}
      sx={{
        height: '100%',
        overflow: 'hidden',
        outline: (t) => (selected ? `2px solid ${t.palette.primary.main}` : 'none'),
        bgcolor: (t) => (selected ? alpha(t.palette.primary.main, 0.06) : undefined),
      }}
    >
      <Box sx={{ height: 110, bgcolor: (t) => alpha(t.palette.primary.main, 0.04), display: 'grid', placeItems: 'center' }}>
        {preview}
      </Box>
      <Box sx={{ p: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" component="div">
          {text}
        </Typography>
      </Box>
    </AcrylicCard>
  )
}

/** Quản trị → Trang trí: choose the site-wide seasonal decoration (by calendar, off, or one fixed theme). */
export function Component() {
  const qc = useQueryClient()
  const manifest = useQuery(manifestQuery)
  const siteMode = useQuery(siteModeQuery)
  const [choice, setChoice] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const current = siteMode.data ?? 'auto'
  const selected = choice ?? current
  const themes = manifest.data?.themes ?? []
  const [today] = useState(() => new Date())
  const todayTheme = pickTheme(manifest.data, today)

  const save = useMutation({
    mutationFn: (mode: string) => decorationClient.update(new UpdateDecorationRequest({ mode })),
    onSuccess: (dto) => {
      qc.setQueryData(siteModeQuery.queryKey, dto.mode ?? 'auto')
      setChoice(null)
      setSaved(true)
    },
  })

  const pick = (mode: string) => {
    setChoice(mode)
    setSaved(false)
    save.reset()
  }

  return (
    <>
      <PageHeader
        title="Trang trí theo mùa"
        eyebrow="Quản trị"
        subtitle="Hình trang trí dịp lễ, Tết hiển thị cho mọi người dùng ở đầu trang, thanh bên và các thẻ số liệu."
      />
      <Box sx={{ mt: 3 }}>
        <PageState
          error={manifest.error ?? siteMode.error}
          loading={manifest.isPending || siteMode.isPending}
          onRetry={() => {
            void manifest.refetch()
            void siteMode.refetch()
          }}
          errorFallback="Không tải được danh sách chủ đề trang trí."
        >
          <SectionLabel sx={{ mb: 1.5 }}>Chế độ</SectionLabel>
          <Grid container spacing={2} role="radiogroup" aria-label="Chế độ trang trí">
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <OptionCard
                index={1}
                selected={selected === 'auto'}
                onSelect={() => pick('auto')}
                title="Tự động theo lịch"
                text={todayTheme ? `Hôm nay: ${todayTheme.name}` : 'Hôm nay không có dịp nào, trang không trang trí.'}
                preview={<PngIcon name="calendar-month" size={48} />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
              <OptionCard
                index={2}
                selected={selected === 'off'}
                onSelect={() => pick('off')}
                title="Tắt"
                text="Không hiển thị trang trí, kể cả trong dịp lễ."
                preview={<PngIcon name="clear" size={48} />}
              />
            </Grid>
          </Grid>

          <SectionLabel sx={{ mt: 4, mb: 1.5 }}>Luôn hiển thị một chủ đề</SectionLabel>
          <Grid container spacing={2} role="radiogroup" aria-label="Chủ đề cố định">
            {themes.map((t, i) => (
              <Grid key={t.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <OptionCard
                  index={i + 3}
                  selected={selected === t.id}
                  onSelect={() => pick(t.id)}
                  title={t.name}
                  text={`Theo lịch: ${windowLabel(t)}`}
                  preview={
                    <Box
                      component="img"
                      src={decorationUrl(t.id, 'hero')}
                      alt=""
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right center' }}
                    />
                  }
                />
              </Grid>
            ))}
          </Grid>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mt: 3, alignItems: { sm: 'center' } }}>
            <Button
              variant="contained"
              disabled={selected === current || save.isPending}
              onClick={() => save.mutate(selected)}
            >
              {save.isPending ? 'Đang lưu…' : 'Lưu'}
            </Button>
            {choice !== null && choice !== current && (
              <Button onClick={() => setChoice(null)} disabled={save.isPending}>
                Hủy
              </Button>
            )}
            {saved && <Alert severity="success">Đã lưu. Người dùng thấy thay đổi khi tải lại trang.</Alert>}
            {save.isError && <Alert severity="error">{errorMessage(save.error, 'Không lưu được chế độ trang trí.')}</Alert>}
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
            Xem trước một chủ đề chỉ trên trình duyệt của bạn: thêm <code>?decor=tet</code> (hoặc tên thư mục khác) vào
            địa chỉ trang; <code>?decor</code> để quay lại cài đặt chung.
          </Typography>
        </PageState>
      </Box>
    </>
  )
}
