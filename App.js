import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

class SongNode {
  constructor(id, title, artist) {
    this.id = id;
    this.title = title;
    this.artist = artist;
    this.next = null;
    this.prev = null;
  }
}

export default function App() {
  const [head, setHead] = useState(null);
  const [current, setCurrent] = useState(null);
  const [inputTitle, setInputTitle] = useState('');
  const [inputArtist, setInputArtist] = useState('');
  
  // Force re-render ekata counter ekak use karamu, 
  // linked list wage complex data structures waladi eka lesiyi.
  const [, setTick] = useState(0); 

  const addSong = () => {
    if (!inputTitle || !inputArtist) return;
    const newNode = new SongNode(Date.now(), inputTitle, inputArtist);
    
    if (!head) {
      setHead(newNode);
      setCurrent(newNode);
    } else {
      let temp = head;
      while (temp.next) temp = temp.next;
      temp.next = newNode;
      newNode.prev = temp;
      // Head eka update karala state ekata kiyanna screen eka refresh karanna kiyala
      setTick(t => t + 1); 
    }
    setInputTitle(''); setInputArtist('');
  };

  const renderList = () => {
    let nodes = [];
    let temp = head;
    while (temp) {
      const nodeRef = temp; 
      const isCurrent = current && nodeRef.id === current.id;
      nodes.push(
        <TouchableOpacity 
          key={nodeRef.id} 
          onPress={() => setCurrent(nodeRef)}
          style={[styles.nodeCard, isCurrent && styles.activeNode]}
        >
          <Text style={isCurrent ? styles.activeText : styles.nodeText}>
            {nodeRef.title} - {nodeRef.artist}
          </Text>
        </TouchableOpacity>
      );
      temp = temp.next;
    }
    return nodes;
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>🎵 DSA Music Player</Text>
      
      <View style={styles.inputArea}>
        <TextInput style={styles.input} placeholder="Song Title" value={inputTitle} onChangeText={setInputTitle} placeholderTextColor="#888" />
        <TextInput style={styles.input} placeholder="Artist Name" value={inputArtist} onChangeText={setInputArtist} placeholderTextColor="#888" />
        <TouchableOpacity style={styles.addButton} onPress={addSong}>
          <Text style={{color: 'white', fontWeight: 'bold'}}>ADD TO LINKED LIST</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.nowPlayingCard}>
        <Text style={{color: '#007AFF', fontSize: 12, fontWeight: 'bold'}}>NOW PLAYING (Current Node)</Text>
        <Text style={styles.currentTitle}>{current ? current.title : "No Song Selected"}</Text>
        <Text style={styles.currentArtist}>{current ? current.artist : "List is empty"}</Text>
        
        <View style={styles.controls}>
          <TouchableOpacity style={styles.navBtn} onPress={() => current?.prev && setCurrent(current.prev)}>
            <Text style={styles.btnText}>⏮ PREV</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navBtn} onPress={() => current?.next && setCurrent(current.next)}>
            <Text style={styles.btnText}>NEXT ⏭</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.subTitle}>Visualized Doubly Linked List:</Text>
      <ScrollView style={styles.playlist}>
        {head ? renderList() : <Text style={{textAlign: 'center', marginTop: 20}}>No nodes in the list yet.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 20 },
  header: { fontSize: 26, fontWeight: 'bold', textAlign: 'center', marginVertical: 20, color: '#1a1a1a' },
  inputArea: { marginBottom: 20, backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10 },
  input: { backgroundColor: 'white', padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  addButton: { backgroundColor: '#28a745', padding: 15, borderRadius: 8, alignItems: 'center' },
  nowPlayingCard: { backgroundColor: '#1a1a1a', padding: 20, borderRadius: 15, marginBottom: 20 },
  currentTitle: { color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: 10 },
  currentArtist: { color: '#ccc', fontSize: 16, marginBottom: 15 },
  controls: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: '#333', paddingTop: 15 },
  navBtn: { padding: 10 },
  btnText: { color: '#007AFF', fontSize: 16, fontWeight: 'bold' },
  subTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  playlist: { flex: 1 },
  nodeCard: { padding: 15, backgroundColor: '#f0f0f0', marginBottom: 8, borderRadius: 10, borderLeftWidth: 5, borderLeftColor: '#ccc' },
  activeNode: { backgroundColor: '#e7f3ff', borderLeftColor: '#007AFF' },
  nodeText: { fontSize: 16, color: '#333' },
  activeText: { fontSize: 16, color: '#007AFF', fontWeight: 'bold' }
});