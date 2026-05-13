import React, { useState, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Image,
  ActivityIndicator,
} from 'react-native';

// ─── Types ────────────────────────────────────────────────────────────────────

type Song = {
  id: number;
  trackId: number;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  previewUrl: string;
};

type ItunesResult = {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string;
  artworkUrl100: string;
  previewUrl: string;
  kind: string;
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Page() {
  // Playlist state
  const [songs, setSongs] = useState<Song[]>([]);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [filterQuery, setFilterQuery] = useState('');

  // Audio State
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  // iTunes search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ItunesResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Audio Logic ───────────────────────────────────────────────────────────

  const playTrack = async (url: string) => {
    try {
      if (sound) {
        await sound.unloadAsync(); // කලින් ප්ලේ වුණු එක නවත්තනවා
      }
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: url },
        { shouldPlay: true }
      );
      setSound(newSound);
      setIsPlaying(true);

      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
    } catch (error) {
      console.log("Play error:", error);
    }
  };

  const togglePlay = async () => {
    if (!sound && currentSong) {
      await playTrack(currentSong.previewUrl);
      return;
    }
    if (sound) {
      if (isPlaying) {
        await sound.pauseAsync();
      } else {
        await sound.playAsync();
      }
      setIsPlaying(!isPlaying);
    }
  };

  // ─── Playlist helpers ──────────────────────────────────────────────────────

  const currentIndex = songs.findIndex(s => s.id === currentId);
  const currentSong = currentIndex !== -1 ? songs[currentIndex] : null;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex !== -1 && currentIndex < songs.length - 1;

  const filtered = filterQuery.trim()
    ? songs.filter(
        s =>
          s.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
          s.artist.toLowerCase().includes(filterQuery.toLowerCase()),
      )
    : songs;

  // ─── iTunes Search ─────────────────────────────────────────────────────────

  const searchItunes = useCallback(async (q: string) => {
    if (!q.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    setIsSearching(true);
    setShowResults(true);
    try {
      const encoded = encodeURIComponent(q);
      const url = `https://itunes.apple.com/search?term=${encoded}&media=music&entity=song&limit=8`;
      const res = await fetch(url);
      const data = await res.json();
      const resultSongs: ItunesResult[] = (data.results || []).filter(
        (r: ItunesResult) => r.kind === 'song',
      );
      setSearchResults(resultSongs);
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const onSearchChange = (text: string) => {
    setSearchQuery(text);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!text.trim()) {
      setShowResults(false);
      setSearchResults([]);
      return;
    }
    searchTimerRef.current = setTimeout(() => searchItunes(text), 600);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowResults(false);
  };

  // ─── Add song from iTunes result ───────────────────────────────────────────

  const addFromItunes = (result: ItunesResult) => {
    const alreadyAdded = songs.some(s => s.trackId === result.trackId);
    if (alreadyAdded) return;

    const newSong: Song = {
      id: Date.now(),
      trackId: result.trackId,
      title: result.trackName,
      artist: result.artistName,
      album: result.collectionName,
      artwork: (result.artworkUrl100 || '').replace('100x100', '60x60'),
      previewUrl: result.previewUrl || '',
    };

    setSongs(prev => [...prev, newSong]);
    
    // මුල්ම සින්දුව නම් ඒක සිලෙක්ට් කරලා ප්ලේ කරනවා
    if (songs.length === 0) {
      setCurrentId(newSong.id);
      playTrack(newSong.previewUrl);
    }

    clearSearch();
  };

  // ─── Playback controls ─────────────────────────────────────────────────────

  const goNext = () => {
    if (hasNext) {
      const nextSong = songs[currentIndex + 1];
      setCurrentId(nextSong.id);
      playTrack(nextSong.previewUrl);
    }
  };

  const goPrev = () => {
    if (hasPrev) {
      const prevSong = songs[currentIndex - 1];
      setCurrentId(prevSong.id);
      playTrack(prevSong.previewUrl);
    }
  };

  const selectSong = (id: number) => {
    const song = songs.find(s => s.id === id);
    setConfirmDeleteId(null);
    setCurrentId(id);
    if (song) playTrack(song.previewUrl);
  };

  const confirmDelete = async (id: number) => {
    const idx = songs.findIndex(s => s.id === id);
    const updated = songs.filter(s => s.id !== id);
    
    if (id === currentId && sound) {
      await sound.stopAsync();
      setIsPlaying(false);
    }

    setSongs(updated);
    
    if (id === currentId) {
      if (updated.length === 0) {
        setCurrentId(null);
      } else {
        const nextIdx = Math.min(idx, updated.length - 1);
        setCurrentId(updated[nextIdx].id);
        playTrack(updated[nextIdx].previewUrl);
      }
    }
    setConfirmDeleteId(null);
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>🎵 DSA Music Player</Text>

      {/* ── iTunes Search Bar ── */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🎵</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Song name or artist search karanna..."
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholderTextColor="#888"
          returnKeyType="search"
          onSubmitEditing={() => searchItunes(searchQuery)}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={clearSearch} style={styles.clearBtn}>
            <Text style={styles.clearText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Search Results Dropdown ── */}
      {showResults && (
        <View style={styles.resultsBox}>
          {isSearching ? (
            <View style={styles.searchingRow}>
              <ActivityIndicator size="small" color="#7F77DD" />
              <Text style={styles.searchingText}>  iTunes search karanawa...</Text>
            </View>
          ) : searchResults.length === 0 ? (
            <Text style={styles.noResultsText}>Results nehe. Wena namak liyanda.</Text>
          ) : (
            <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
              {searchResults.map(result => {
                const alreadyAdded = songs.some(s => s.trackId === result.trackId);
                const art = (result.artworkUrl100 || '').replace('100x100', '60x60');
                return (
                  <View key={result.trackId} style={styles.resultItem}>
                    <Image source={{ uri: art }} style={styles.resultArt} />
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultTitle} numberOfLines={1}>{result.trackName}</Text>
                      <Text style={styles.resultArtist} numberOfLines={1}>{result.artistName}</Text>
                    </View>
                    <View style={styles.resultActions}>
                      <TouchableOpacity
                        style={styles.previewBtn}
                        onPress={() => playTrack(result.previewUrl)}
                      >
                        <Text style={styles.previewBtnText}>▶</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.addBtn, alreadyAdded && styles.addBtnDone]}
                        onPress={() => !alreadyAdded && addFromItunes(result)}
                        disabled={alreadyAdded}
                      >
                        <Text style={[styles.addBtnText, alreadyAdded && styles.addBtnTextDone]}>
                          {alreadyAdded ? '✓' : '+ Add'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* ── Now Playing Card ── */}
      <View style={styles.nowPlayingCard}>
        <Text style={styles.nowPlayingLabel}>NOW PLAYING</Text>
        {currentSong ? (
          <View style={styles.npMeta}>
            <Image source={{ uri: currentSong.artwork }} style={styles.npArt} />
            <View style={{ flex: 1 }}>
              <Text style={styles.currentTitle} numberOfLines={1}>{currentSong.title}</Text>
              <Text style={styles.currentArtist} numberOfLines={1}>{currentSong.artist}</Text>
            </View>
          </View>
        ) : (
          <View>
            <Text style={styles.currentTitle}>No Song Selected</Text>
            <Text style={styles.currentArtist}>Songs add karanna udata search karanna</Text>
          </View>
        )}

        <View style={styles.controls}>
          <TouchableOpacity style={[styles.navBtn, !hasPrev && styles.disabledBtn]} onPress={goPrev} disabled={!hasPrev}>
            <Text style={styles.btnText}>⏮ PREV</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.playPauseBtn, !currentSong && styles.disabledBtn]} onPress={togglePlay} disabled={!currentSong}>
            <Text style={styles.playPauseText}>{isPlaying ? '⏸  PAUSE' : '▶  PLAY'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.navBtn, !hasNext && styles.disabledBtn]} onPress={goNext} disabled={!hasNext}>
            <Text style={styles.btnText}>NEXT ⏭</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Playlist Filter ── */}
      <View style={styles.filterContainer}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Playlist filter karanna..."
          value={filterQuery}
          onChangeText={setFilterQuery}
          placeholderTextColor="#aaa"
        />
      </View>

      <Text style={styles.subTitle}>My Playlist ({songs.length} songs)</Text>

      {/* ── Playlist ── */}
      <ScrollView style={styles.playlist} keyboardShouldPersistTaps="handled">
        {filtered.length === 0 ? (
          <Text style={styles.emptyText}>Playlist empty. Search and add songs!</Text>
        ) : (
          filtered.map(song => {
            const isCurrent = song.id === currentId;
            return (
              <View key={song.id}>
                <View style={[styles.nodeCard, isCurrent && styles.activeNode]}>
                  <TouchableOpacity style={styles.nodeLeft} onPress={() => selectSong(song.id)}>
                    {isCurrent && isPlaying ? (
                      <View style={styles.barsContainer}>
                         <View style={[styles.bar, {height: 10}]} /><View style={[styles.bar, {height: 14}]} /><View style={[styles.bar, {height: 7}]} />
                      </View>
                    ) : (
                      <View style={styles.dot} />
                    )}
                    <Image source={{ uri: song.artwork }} style={styles.listArt} />
                    <View style={{ flex: 1 }}>
                      <Text style={isCurrent ? styles.activeText : styles.nodeText} numberOfLines={1}>{song.title}</Text>
                      <Text style={styles.nodeArtist} numberOfLines={1}>{song.artist}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.removeBtn} onPress={() => setConfirmDeleteId(song.id)}>
                    <Text style={styles.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                </View>
                {confirmDeleteId === song.id && (
                  <View style={styles.confirmBox}>
                    <Text style={styles.confirmText}>Delete "{song.title}"?</Text>
                    <View style={styles.confirmBtns}>
                      <TouchableOpacity onPress={() => setConfirmDeleteId(null)} style={styles.cancelConfirmBtn}><Text>No</Text></TouchableOpacity>
                      <TouchableOpacity onPress={() => confirmDelete(song.id)} style={styles.deleteConfirmBtn}><Text style={{color:'white'}}>Yes</Text></TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 20 },
  header: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginVertical: 20 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f2f2f2', borderRadius: 12, paddingHorizontal: 12, marginBottom: 10 },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15 },
  clearBtn: { padding: 5 },
  clearText: { color: '#999', fontSize: 18 },
  resultsBox: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#eee', marginBottom: 10, elevation: 3 },
  searchingRow: { flexDirection: 'row', alignItems: 'center', padding: 15 },
  searchingText: { color: '#888' },
  noResultsText: { textAlign: 'center', padding: 15, color: '#888' },
  resultItem: { flexDirection: 'row', alignItems: 'center', padding: 10, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  resultArt: { width: 40, height: 40, borderRadius: 5 },
  resultInfo: { flex: 1, marginLeft: 10 },
  resultTitle: { fontSize: 14, fontWeight: 'bold' },
  resultArtist: { fontSize: 12, color: '#666' },
  resultActions: { flexDirection: 'row', gap: 10 },
  previewBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#eee', justifyContent: 'center', alignItems: 'center' },
  previewBtnText: { color: '#7F77DD', fontWeight: 'bold' },
  addBtn: { backgroundColor: '#7F77DD', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  addBtnDone: { backgroundColor: '#ccc' },
  addBtnText: { color: 'white', fontWeight: 'bold', fontSize: 12 },
  addBtnTextDone: { color: '#666' },
  nowPlayingCard: { backgroundColor: '#1a1a1a', padding: 20, borderRadius: 15, marginBottom: 20 },
  nowPlayingLabel: { color: '#7F77DD', fontSize: 10, fontWeight: 'bold' },
  npMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  npArt: { width: 50, height: 50, borderRadius: 10 },
  currentTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 12 },
  currentArtist: { color: '#aaa', fontSize: 13, marginLeft: 12 },
  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20 },
  navBtn: { padding: 10 },
  btnText: { color: '#7F77DD', fontWeight: 'bold' },
  playPauseBtn: { backgroundColor: '#7F77DD', paddingHorizontal: 25, paddingVertical: 10, borderRadius: 20 },
  playPauseText: { color: 'white', fontWeight: 'bold' },
  disabledBtn: { opacity: 0.3 },
  filterContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f2f2f2', borderRadius: 10, paddingHorizontal: 10, marginBottom: 15 },
  subTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  playlist: { flex: 1 },
  nodeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 10, borderRadius: 10, marginBottom: 8, borderLeftWidth: 4, borderLeftColor: '#eee' },
  activeNode: { backgroundColor: '#EEEDFE', borderLeftColor: '#7F77DD' },
  nodeLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  listArt: { width: 35, height: 35, borderRadius: 5, marginLeft: 10 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ddd' },
  barsContainer: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 3, backgroundColor: '#7F77DD' },
  nodeText: { fontSize: 14, fontWeight: '500', marginLeft: 10 },
  nodeArtist: { fontSize: 12, color: '#888', marginLeft: 10 },
  activeText: { fontSize: 14, fontWeight: 'bold', color: '#7F77DD', marginLeft: 10 },
  removeBtn: { width: 25, height: 25, borderRadius: 13, backgroundColor: '#ffefef', justifyContent: 'center', alignItems: 'center' },
  removeBtnText: { color: '#ff3b30', fontSize: 12 },
  confirmBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, backgroundColor: '#fff0f0', borderRadius: 8, marginBottom: 10 },
  confirmText: { fontSize: 12, color: '#ff3b30' },
  confirmBtns: { flexDirection: 'row', gap: 10 },
  cancelConfirmBtn: { padding: 5 },
  deleteConfirmBtn: { backgroundColor: '#ff3b30', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 5 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20 }
});