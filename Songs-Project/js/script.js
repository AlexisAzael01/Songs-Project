    // Inicializar iconos
    lucide.createIcons();

    // Estructura de datos para canciones
    let songs = JSON.parse(localStorage.getItem('songs')) || [
      {
        id: 1,
        title: 'Let It Be',
        artist: 'The Beatles',
        key: 'C',
        content: '[C]When I find myself in [G]times of trouble\nMother [Am]Mary comes to me\n[F]Speaking words of wisdom, [C]let it be\n\n[C]And in my hour of [G]darkness\nShe is [Am]standing right in front of me\n[F]Speaking words of wisdom, [C]let it be'
      },
      {
        id: 2,
        title: 'Hotel California',
        artist: 'Eagles',
        key: 'B',
        content: '[B]On a dark desert [F#m]highway, cool [B]wind in my hair\nWarm [E]colored lights in the [F#m]distance\n[B]Never fading, [E]never true\n\n[B]So I called out to the [F#m]man on the gas station\n"Bring out [B]some water to me"\n[E]His eyes were [F#m]thin and [E]hungry\n[B]He was [E]half [F#m]crazy'
      }
    ];

    // Variables de estado
    let currentSongId = null;
    let isEditing = false;
    let currentTranspose = 0;
    let originalKey = '';

    // Elementos del DOM
    const songListScreen = document.getElementById('songListScreen');
    const songViewScreen = document.getElementById('songViewScreen');
    const songEditScreen = document.getElementById('songEditScreen');
    const songList = document.getElementById('songList');
    const searchInput = document.getElementById('searchInput');
    const songTitle = document.getElementById('songTitle');
    const songArtist = document.getElementById('songArtist');
    const songContent = document.getElementById('songContent');
    const editTitle = document.getElementById('editTitle');
    const editArtist = document.getElementById('editArtist');
    const editContent = document.getElementById('editContent');
    const editKey = document.getElementById('editKey');
    const currentKeyDisplay = document.getElementById('currentKeyDisplay');
    const keySuggestions = document.getElementById('keySuggestions');

    // Todos los acordes posibles para sugerencias
    const allChords = [
      'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
      'Cm', 'C#m', 'Dm', 'D#m', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'A#m', 'Bm',
      'C7', 'C#7', 'D7', 'D#7', 'E7', 'F7', 'F#7', 'G7', 'G#7', 'A7', 'A#7', 'B7',
      'Cm7', 'C#m7', 'Dm7', 'D#m7', 'Em7', 'Fm7', 'F#m7', 'Gm7', 'G#m7', 'Am7', 'A#m7', 'Bm7',
      'Cmaj7', 'C#maj7', 'Dmaj7', 'D#maj7', 'Emaj7', 'Fmaj7', 'F#maj7', 'Gmaj7', 'G#maj7', 'Amaj7', 'A#maj7', 'Bmaj7'
    ];

    // Mapeo de notas a índices
    const noteToIndex = { 'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11, 'Cb': 11 };
    const indexToNote = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

    // Transposición de acordes
    function transposeChord(chord, semitones) {
      const match = chord.match(/^([A-G][#b]?)(.*)$/);
      if (!match) return chord;
      
      let baseNote = match[1];
      const modifier = match[2];
      
      // Convertir bemoles a sostenidos para consistencia
      if (baseNote.includes('b')) {
        if (baseNote === 'Bb') baseNote = 'A#';
        else if (baseNote === 'Eb') baseNote = 'D#';
        else if (baseNote === 'Ab') baseNote = 'G#';
        else if (baseNote === 'Db') baseNote = 'C#';
        else if (baseNote === 'Gb') baseNote = 'F#';
        else if (baseNote === 'Cb') baseNote = 'B';
      }
      
      if (!(baseNote in noteToIndex)) return chord;
      
      let newIndex = (noteToIndex[baseNote] + semitones + 12) % 12;
      return indexToNote[newIndex] + modifier;
    }

    function transposeContent(content, semitones) {
      if (semitones === 0) return content;
      
      return content.replace(/\[([^\]]+)\]/g, (match, chord) => {
        const chords = chord.split(' ');
        const transposedChords = chords.map(c => transposeChord(c, semitones));
        return '[' + transposedChords.join(' ') + ']';
      });
    }

    // Actualizar botones de transposición
    function updateTransposeButtons() {
      document.querySelectorAll('.trans-btn').forEach(btn => {
        btn.classList.remove('active');
      });
      
      if (currentTranspose === 0) {
        document.getElementById('resetTranspose').classList.add('active');
      } else if (currentTranspose === -1) {
        document.getElementById('transposeDown1').classList.add('active');
      } else if (currentTranspose === 1) {
        document.getElementById('transposeUp1').classList.add('active');
      }
    }

    // Mostrar sugerencias de acordes
    function showKeySuggestions() {
      const input = editKey.value.toLowerCase();
      if (input.length < 1) {
        keySuggestions.style.display = 'none';
        return;
      }
      
      const filtered = allChords.filter(chord => 
        chord.toLowerCase().includes(input)
      );
      
      if (filtered.length === 0) {
        keySuggestions.style.display = 'none';
        return;
      }
      
      keySuggestions.innerHTML = '';
      filtered.slice(0, 8).forEach(chord => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.textContent = chord;
        item.addEventListener('click', () => {
          editKey.value = chord;
          keySuggestions.style.display = 'none';
        });
        keySuggestions.appendChild(item);
      });
      
      keySuggestions.style.display = 'block';
    }

    // Ocultar sugerencias al hacer clic fuera
    document.addEventListener('click', (e) => {
      if (e.target !== editKey) {
        keySuggestions.style.display = 'none';
      }
    });

    // Renderizar lista de canciones
    function renderSongList() {
      const searchTerm = searchInput.value.toLowerCase();
      const filteredSongs = songs.filter(song => 
        song.title.toLowerCase().includes(searchTerm) || 
        song.artist.toLowerCase().includes(searchTerm)
      );
      
      songList.innerHTML = '';
      
      if (filteredSongs.length === 0) {
        songList.innerHTML = '<p class="text-center text-gray-500 py-4">No se encontraron canciones</p>';
        return;
      }
      
      filteredSongs.forEach(song => {
        const songItem = document.createElement('div');
        songItem.className = 'bg-white p-4 rounded-lg shadow cursor-pointer hover:shadow-md transition-shadow';
        songItem.innerHTML = `
          <h3 class="font-semibold text-gray-800">${song.title}</h3>
          <p class="text-gray-600">${song.artist} <span class="text-sm text-gray-500">(Tonalidad: ${song.key})</span></p>
        `;
        
        songItem.addEventListener('click', () => {
          openSong(song.id);
        });
        
        songList.appendChild(songItem);
      });
    }

    // Abrir una canción
    function openSong(songId) {
      const song = songs.find(s => s.id === songId);
      if (!song) return;
      
      currentSongId = songId;
      songTitle.textContent = song.title;
      songArtist.textContent = song.artist;
      
      // Guardar la tonalidad original y mostrar
      originalKey = song.key;
      updateKeyDisplay();
      
      // Mostrar contenido con acordes
      displaySongContent(song.content);
      
      songListScreen.classList.add('hidden');
      songViewScreen.classList.remove('hidden');
      songEditScreen.classList.add('hidden');
      
      // Resetear transposición
      currentTranspose = 0;
      updateTransposeButtons();
    }
    // Función para eliminar canción
function deleteSong() {
  if (!currentSongId) return;
  
  if (confirm('¿Estás seguro de que quieres eliminar esta canción? Esta acción no se puede deshacer.')) {
    songs = songs.filter(song => song.id !== currentSongId);
    saveToStorage();
    
    // Volver a la lista de canciones
    songViewScreen.classList.add('hidden');
    songListScreen.classList.remove('hidden');
    renderSongList();
  }
}
 // Event listener para eliminar canción
document.getElementById('deleteSongBtn').addEventListener('click', deleteSong);

// Asegurar que el icono de eliminar se cargue
setTimeout(() => {
  lucide.createIcons();
}, 100);

    // Actualizar visualización de la tonalidad
    function updateKeyDisplay() {
      if (currentTranspose === 0) {
        currentKeyDisplay.textContent = `Tono: ${originalKey}`;
      } else {
        const transposedKey = transposeChord(originalKey, currentTranspose);
        currentKeyDisplay.textContent = `Tono: ${transposedKey} (${originalKey} ${currentTranspose > 0 ? '+' : ''}${currentTranspose})`;
      }
    }

    // Mostrar contenido de la canción con acordes resaltados
    function displaySongContent(content) {
      const transposedContent = transposeContent(content, currentTranspose);
      
      // Reemplazar [acorde] con <span class="chord">acorde</span>
      const formattedContent = transposedContent
        .replace(/\[([^\]]+)\]/g, '<span class="chord">$1</span>')
        .replace(/\n/g, '<br>');
      
      songContent.innerHTML = formattedContent;
    }

    // Abrir modo edición
    function openEditSong(songId) {
      const song = songs.find(s => s.id === songId);
      if (!song) return;
      
      editTitle.value = song.title;
      editArtist.value = song.artist;
      editContent.value = song.content;
      editKey.value = song.key || '';
      
      songViewScreen.classList.add('hidden');
      songEditScreen.classList.remove('hidden');
      
      isEditing = true;
    }

    // Guardar canción
    function saveSong() {
      const title = editTitle.value.trim();
      const artist = editArtist.value.trim();
      const content = editContent.value.trim();
      const key = editKey.value.trim();
      
      if (!title || !content || !key) {
        alert('Por favor, completa todos los campos obligatorios (*):\n- Título\n- Letra con acordes\n- Tonalidad Original');
        return;
      }
      
      if (isEditing) {
        // Actualizar canción existente
        const songIndex = songs.findIndex(s => s.id === currentSongId);
        if (songIndex !== -1) {
          songs[songIndex] = {
            ...songs[songIndex],
            title,
            artist,
            key,
            content
          };
        }
      } else {
        // Crear nueva canción
        const newSong = {
          id: Date.now(),
          title,
          artist,
          key,
          content
        };
        songs.unshift(newSong);
        currentSongId = newSong.id;
      }
      
      // Guardar en localStorage
      saveToStorage();
      
      // Volver a la vista de canción
      openSong(currentSongId);
    }

    // Crear nueva canción
    function createNewSong() {
      editTitle.value = '';
      editArtist.value = '';
      editContent.value = '';
      editKey.value = '';
      
      currentSongId = null;
      isEditing = false;
      
      songListScreen.classList.add('hidden');
      songEditScreen.classList.remove('hidden');
    }

    // Guardar en localStorage
    function saveToStorage() {
      try {
        localStorage.setItem('songs', JSON.stringify(songs));
      } catch (e) {
        console.error('Error al guardar en localStorage:', e);
        alert('No se pudo guardar la canción. Asegúrate de que tu navegador permita almacenamiento local.');
      }
    }

    // Event Listeners
    document.getElementById('addSongBtn').addEventListener('click', createNewSong);
    document.getElementById('backToListBtn').addEventListener('click', () => {
      songViewScreen.classList.add('hidden');
      songListScreen.classList.remove('hidden');
    });
    document.getElementById('editSongBtn').addEventListener('click', () => {
      openEditSong(currentSongId);
    });
    document.getElementById('cancelEditBtn').addEventListener('click', () => {
      if (currentSongId) {
        openSong(currentSongId);
      } else {
        songEditScreen.classList.add('hidden');
        songListScreen.classList.remove('hidden');
      }
    });
    document.getElementById('saveSongBtn').addEventListener('click', saveSong);
    
    // Búsqueda
    searchInput.addEventListener('input', renderSongList);
    
    // Sugerencias de tonalidad
    editKey.addEventListener('input', showKeySuggestions);
    editKey.addEventListener('focus', showKeySuggestions);
    
    // Transposición con botones
    document.getElementById('transposeDown1').addEventListener('click', () => {
      currentTranspose -= 1;
      updateTransposeButtons();
      updateKeyDisplay();
      const song = songs.find(s => s.id === currentSongId);
      if (song) displaySongContent(song.content);
    });
    
    document.getElementById('transposeUp1').addEventListener('click', () => {
      currentTranspose += 1;
      updateTransposeButtons();
      updateKeyDisplay();
      const song = songs.find(s => s.id === currentSongId);
      if (song) displaySongContent(song.content);
    });
    
    document.getElementById('resetTranspose').addEventListener('click', () => {
      currentTranspose = 0;
      updateTransposeButtons();
      updateKeyDisplay();
      const song = songs.find(s => s.id === currentSongId);
      if (song) displaySongContent(song.content);
    });

    // Inicializar la aplicación
    renderSongList();
    updateTransposeButtons();
