import { useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import "./global.css";

const RPC = "https://api.mainnet-beta.solana.com";

const rpc = async (method: string, params: any[]) => {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message);
  return json.result;
};

const getBalance = async (addr: string) => {
  const result = await rpc("getBalance", [addr]);
  return result.value / 1_000_000_000;
};

const getTokens = async (addr: string) => {
  const result = await rpc("getTokenAccountsByOwner", [
    addr,
    { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
    { encoding: "jsonParsed" },
  ]);
  return (result.value || [])
    .map((a: any) => ({
      mint: a.account.data.parsed.info.mint,
      amount: a.account.data.parsed.info.tokenAmount.uiAmount,
      decimals: a.account.data.parsed.info.tokenAmount.decimals,
    }))
    .filter((t: any) => t.amount > 0);
};

const getTxns = async (addr: string) => {
  const sigs = await rpc("getSignaturesForAddress", [addr, { limit: 10 }]);
  return sigs.map((s: any) => ({
    sig: s.signature,
    time: s.blockTime,
    ok: !s.err,
  }));
};

const short = (s: string, n = 4) => `${s.slice(0, n)}...${s.slice(-n)}`;

const timeAgo = (ts: number) => {
  const s = Math.floor(Date.now() / 1000 - ts);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

const formatNumber = (num: number) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
  return num.toFixed(4);
};

export default function App() {
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [tokens, setTokens] = useState<any[]>([]);
  const [txns, setTxns] = useState<any[]>([]);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert("Copied!", "Address copied to clipboard");
  };

  const search = async (addr?: string) => {
    const searchAddr = (addr || address).trim();
    if (!searchAddr) return Alert.alert("Enter a wallet address");

    setLoading(true);
    try {
      const [bal, tok, tx] = await Promise.all([
        getBalance(searchAddr),
        getTokens(searchAddr),
        getTxns(searchAddr),
      ]);
      setBalance(bal);
      setTokens(tok);
      setTxns(tx);
      setAddress(searchAddr);
      
      // Add to search history
      if (!searchHistory.includes(searchAddr)) {
        setSearchHistory([searchAddr, ...searchHistory.slice(0, 4)]);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to fetch wallet data");
    }
    setLoading(false);
  };

  const clearSearch = () => {
    setAddress("");
    setBalance(null);
    setTokens([]);
    setTxns([]);
  };

  return (
    <SafeAreaView className="flex-1 bg-solana-dark">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="bg-solana-card border-b border-solana-border px-5 pt-4 pb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-3xl font-bold text-white">SolTrack</Text>
              <Text className="text-sm text-gray-400 mt-1">Wallet Explorer</Text>
            </View>
            {balance !== null && (
              <TouchableOpacity
                onPress={() => search()}
                disabled={loading}
                className="bg-solana-green/20 p-3 rounded-full"
              >
                <Ionicons name="refresh" size={20} color="#14F195" />
              </TouchableOpacity>
            )}
          </View>

          {/* Search Bar */}
          <View className="flex-row gap-2">
            <View className="flex-1 relative">
              <TextInput
                className="bg-solana-dark text-white p-4 pr-12 rounded-xl text-sm border border-solana-border"
                placeholder="Enter Solana wallet address..."
                placeholderTextColor="#666"
                value={address}
                onChangeText={setAddress}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={() => search()}
              />
              {address.length > 0 && (
                <TouchableOpacity
                  onPress={clearSearch}
                  className="absolute right-3 top-4"
                >
                  <Ionicons name="close-circle" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              className="bg-solana-green p-4 rounded-xl items-center justify-center min-w-[80px]"
              onPress={() => search()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Ionicons name="search" size={20} color="#000" />
              )}
            </TouchableOpacity>
          </View>

          {/* Search History */}
          {searchHistory.length > 0 && balance === null && (
            <View className="mt-4">
              <Text className="text-xs text-gray-500 mb-2 uppercase tracking-wider">Recent Searches</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2">
                {searchHistory.map((addr, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => search(addr)}
                    className="bg-solana-dark px-3 py-2 rounded-lg border border-solana-border"
                  >
                    <Text className="text-white text-xs font-mono">{short(addr, 6)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View className="px-5 pt-6 pb-8 gap-6">
          {/* Stats Cards */}
          {balance !== null && (
            <>
              <View className="flex-row gap-3 mb-2">
                <View className="flex-1 bg-solana-card p-4 rounded-xl border border-solana-border">
                  <View className="flex-row items-center gap-2 mb-2">
                    <Ionicons name="wallet" size={16} color="#14F195" />
                    <Text className="text-xs text-gray-400 uppercase tracking-wider">Balance</Text>
                  </View>
                  <Text className="text-2xl font-bold text-white">{formatNumber(balance)}</Text>
                  <Text className="text-xs text-gray-500 mt-1">SOL</Text>
                </View>
                <View className="flex-1 bg-solana-card p-4 rounded-xl border border-solana-border">
                  <View className="flex-row items-center gap-2 mb-2">
                    <Ionicons name="apps" size={16} color="#14F195" />
                    <Text className="text-xs text-gray-400 uppercase tracking-wider">Tokens</Text>
                  </View>
                  <Text className="text-2xl font-bold text-white">{tokens.length}</Text>
                  <Text className="text-xs text-gray-500 mt-1">SPL Tokens</Text>
                </View>
                <View className="flex-1 bg-solana-card p-4 rounded-xl border border-solana-border">
                  <View className="flex-row items-center gap-2 mb-2">
                    <Ionicons name="swap-horizontal" size={16} color="#14F195" />
                    <Text className="text-xs text-gray-400 uppercase tracking-wider">Transactions</Text>
                  </View>
                  <Text className="text-2xl font-bold text-white">{txns.length}</Text>
                  <Text className="text-xs text-gray-500 mt-1">Recent</Text>
                </View>
              </View>

              {/* Address Card */}
              <View className="bg-solana-card p-5 rounded-xl border border-solana-border">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-xs text-gray-400 mb-2 uppercase tracking-wider">Wallet Address</Text>
                    <Text className="text-sm text-white font-mono" numberOfLines={1}>
                      {address}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => copyToClipboard(address)}
                    className="bg-solana-green/20 p-3 rounded-lg ml-3"
                  >
                    <Ionicons name={copied ? "checkmark" : "copy"} size={18} color="#14F195" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`https://solscan.io/account/${address}`)}
                  className="flex-row items-center gap-2 mt-4 pt-4 border-t border-solana-border"
                >
                  <Ionicons name="open-outline" size={16} color="#14F195" />
                  <Text className="text-sm text-solana-green">View on Solscan</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Empty State */}
          {balance === null && !loading && (
            <View className="items-center py-12">
              <Ionicons name="wallet-outline" size={64} color="#333" />
              <Text className="text-white text-lg font-semibold mt-4 mb-2">No Wallet Selected</Text>
              <Text className="text-gray-400 text-sm text-center px-8">
                Enter a Solana wallet address above to view balance, tokens, and transaction history
              </Text>
            </View>
          )}

          {/* Loading State */}
          {loading && (
            <View className="gap-4">
              <View className="bg-solana-card p-6 rounded-xl border border-solana-border">
                <ActivityIndicator size="large" color="#14F195" />
                <Text className="text-white text-center mt-4">Loading wallet data...</Text>
              </View>
            </View>
          )}

          {/* SPL Tokens Section */}
          {tokens.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-xl font-bold text-white">SPL Tokens</Text>
                <Text className="text-sm text-gray-400">{tokens.length} tokens</Text>
              </View>
              <FlatList
                data={tokens}
                keyExtractor={(t) => t.mint}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => copyToClipboard(item.mint)}
                    className="flex-row justify-between items-center bg-solana-card p-4 rounded-xl mb-3 border border-solana-border active:opacity-70"
                  >
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2 mb-1">
                        <View className="w-8 h-8 bg-solana-green/20 rounded-full items-center justify-center">
                          <Ionicons name="diamond" size={14} color="#14F195" />
                        </View>
                        <Text className="text-white text-sm font-mono flex-1" numberOfLines={1}>
                          {short(item.mint, 10)}
                        </Text>
                      </View>
                      <Text className="text-xs text-gray-400 ml-10">
                        {item.decimals} decimals
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-solana-green text-base font-bold">
                        {item.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* Transactions Section */}
          {txns.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-xl font-bold text-white">Recent Transactions</Text>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`https://solscan.io/account/${address}`)}
                  className="flex-row items-center gap-1"
                >
                  <Text className="text-sm text-solana-green">View All</Text>
                  <Ionicons name="arrow-forward" size={14} color="#14F195" />
                </TouchableOpacity>
              </View>
              <FlatList
                data={txns}
                keyExtractor={(t) => t.sig}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    className="flex-row justify-between items-center bg-solana-card p-4 rounded-xl mb-3 border border-solana-border active:opacity-70"
                    onPress={() => Linking.openURL(`https://solscan.io/tx/${item.sig}`)}
                  >
                    <View className="flex-1 flex-row items-center gap-3">
                      <View className={`w-10 h-10 rounded-full items-center justify-center ${
                        item.ok ? "bg-green-500/20" : "bg-red-500/20"
                      }`}>
                        <Ionicons
                          name={item.ok ? "checkmark-circle" : "close-circle"}
                          size={20}
                          color={item.ok ? "#14F195" : "#ff4444"}
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-white text-sm font-mono mb-1" numberOfLines={1}>
                          {short(item.sig, 12)}
                        </Text>
                        <Text className="text-gray-400 text-xs">{timeAgo(item.time)}</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
