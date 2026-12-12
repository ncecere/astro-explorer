import { album, encounters } from './score-list.js'
const $ = (id) => document.getElementById(id)
export function credits() {
  const panel = $('credits')
  let opener
  for (const id of ['creditsButton', 'reportCredits', 'pauseCredits']) {
    $(id).onclick = () => {
      opener = $(id)
      panel.showModal()
      panel.scrollTop = 0
    }
  }
  $('closeCredits').onclick = () => panel.close()
  panel.onclose = () => opener?.focus({ preventScroll: true })
  for (const [title, by, id, place] of album) {
    const row = document.createElement('div')
    row.innerHTML = `<small>${place}</small><div><strong>${title}</strong><span>${by}</span></div><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer" aria-label="Source for ${title}">Source ↗</a>`
    $('creditTracks').append(row)
  }
  for (const [boss, title, time] of encounters) {
    const link = document.createElement('a')
    link.href = 'https://www.youtube.com/watch?v=Fwrx7UBAFr0&t=' + time + 's'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.textContent = boss + ' · ' + title + ' ↗'
    $('creditBosses').append(link)
  }
}
