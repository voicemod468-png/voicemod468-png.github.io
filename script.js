let plants = JSON.parse(localStorage.getItem('plants') || '[]');
let editId = '';

const form = document.getElementById('plantForm');
const errorText = document.getElementById('errorText');
const searchInput = document.getElementById('searchInput');
const roomFilter = document.getElementById('roomFilter');
const statusFilter = document.getElementById('statusFilter');

function getDateStr(dateStr, addDays = 0) {
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  d.setDate(d.getDate() + Number(addDays));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getStatus(nextDate) {
  const today = getDateStr();
  if (nextDate < today) return { code: 'overdue', text: 'Полив просрочен' };
  if (nextDate === today) return { code: 'today', text: 'Пора поливать сегодня' };
  return { code: 'later', text: 'Полив позже' };
}

function resetForm() {
  form.reset();
  editId = '';
  dateInput.value = getDateStr();
  saveBtn.textContent = 'Добавить';
  cancelBtn.classList.add('hidden');
  errorText.textContent = '';
}

function render() {
  localStorage.setItem('plants', JSON.stringify(plants));

  const savedRoom = roomFilter.value;
  const rooms = [];
  let needWater = 0;

  for (const p of plants) {
    if (!rooms.includes(p.room)) rooms.push(p.room);
    if (getStatus(getDateStr(p.lastWatered, p.interval)).code !== 'later') needWater++;
  }

  roomFilter.innerHTML = '<option value="all">Все комнаты</option>' +
    rooms.map(r => `<option value="${r}">${r}</option>`).join('');
  if (rooms.includes(savedRoom)) roomFilter.value = savedRoom;

  totalCount.textContent = plants.length;
  needWaterCount.textContent = needWater;
  okCount.textContent = plants.length - needWater;

  const search = searchInput.value.trim().toLowerCase();
  const list = document.getElementById('plantsList');
  list.innerHTML = '';

  for (const p of plants) {
    const nextDate = getDateStr(p.lastWatered, p.interval);
    const st = getStatus(nextDate);

    const okName = p.name.toLowerCase().includes(search);
    const okRoom = roomFilter.value === 'all' || p.room === roomFilter.value;
    const okStatus = statusFilter.value === 'all' || st.code === statusFilter.value;

    if (okName && okRoom && okStatus) {
      list.innerHTML += `
        <div class="card ${st.code}" style="border-left-color: ${p.color}">
          <span class="status-badge ${st.code}">${st.text}</span>
          <h3>${p.name}</h3>
          <div class="species">${p.species}</div>
          <p><b>Комната:</b> ${p.room}</p>
          <p><b>Последний полив:</b> ${p.lastWatered.split('-').reverse().join('.')}</p>
          <p><b>Следующий полив:</b> ${nextDate.split('-').reverse().join('.')}</p>
          <p><b>Интервал:</b> раз в ${p.interval} дн.</p>
          <button class="btn-blue" onclick="waterToday('${p.id}')">Полито сегодня</button>
          <div class="card-btns">
            <button class="btn-gray" onclick="editPlant('${p.id}')">Редактировать</button>
            <button class="btn-red" onclick="deletePlant('${p.id}')">Удалить</button>
          </div>
        </div>`;
    }
  }

  if (!list.innerHTML) list.innerHTML = '<p>Растений не найдено.</p>';
}

function waterToday(id) {
  const p = plants.find(item => item.id === id);
  if (p) p.lastWatered = getDateStr();
  render();
}

function deletePlant(id) {
  if (!confirm('Удалить это растение?')) return;
  plants = plants.filter(p => p.id !== id);
  if (editId === id) resetForm();
  render();
}

function editPlant(id) {
  const p = plants.find(item => item.id === id);
  if (!p) return;
  editId = p.id;
  nameInput.value = p.name;
  speciesInput.value = p.species;
  roomInput.value = p.room;
  dateInput.value = p.lastWatered;
  intervalInput.value = p.interval;
  colorInput.value = p.color;
  saveBtn.textContent = 'Сохранить';
  cancelBtn.classList.remove('hidden');
  errorText.textContent = '';
}

form.onsubmit = function(e) {
  e.preventDefault();
  const interval = Number(intervalInput.value.trim());

  if (!nameInput.value.trim() || !speciesInput.value.trim() || !roomInput.value.trim() || !dateInput.value) {
    errorText.textContent = 'Заполните все поля';
    return;
  }
  if (!Number.isInteger(interval) || interval <= 0) {
    errorText.textContent = 'Интервал должен быть целым числом больше 0';
    return;
  }

  const data = {
    id: editId || String(Date.now()),
    name: nameInput.value.trim(),
    species: speciesInput.value.trim(),
    room: roomInput.value.trim(),
    lastWatered: dateInput.value,
    interval: interval,
    color: colorInput.value
  };

  const index = plants.findIndex(p => p.id === editId);
  if (index !== -1) plants[index] = data;
  else plants.push(data);

  resetForm();
  render();
};

cancelBtn.onclick = resetForm;
searchInput.oninput = render;
roomFilter.onchange = render;
statusFilter.onchange = render;
resetBtn.onclick = function() {
  searchInput.value = '';
  roomFilter.value = 'all';
  statusFilter.value = 'all';
  render();
};

resetForm();
render();
