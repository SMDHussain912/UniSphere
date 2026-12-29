import { StyleSheet } from 'react-native'

export const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, paddingBottom: 64, backgroundColor: '#07091a', flexGrow: 1 },
  title: { color: '#fafaff', fontWeight: '800', fontSize: 30, letterSpacing: -1 },
  heading: { color: '#f7f6ff', fontWeight: '700', fontSize: 19 },
  body: { color: '#c8cae0', fontSize: 16, lineHeight: 25 },
  label: { color: '#bcb3ff', fontWeight: '700', fontSize: 15 },
  error: { color: '#ffadaf', fontSize: 15 },
  panel: { backgroundColor: '#161830', borderRadius: 20, borderWidth: 1, borderColor: '#313354', padding: 18, gap: 12 },
  button: { borderRadius: 15, backgroundColor: '#6847da', padding: 15, alignItems: 'center' },
  action: { fontSize: 16, color: '#fff', fontWeight: '700' },
  input: { fontSize: 16, borderWidth: 1, borderColor: '#535579', backgroundColor: '#12142a', padding: 14, borderRadius: 12, color: '#fff' },
})
