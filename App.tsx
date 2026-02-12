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
const TXNS_PER_PAGE = 5;
const TOKENS_PER_PAGE = 5;
const HISTORY_SHOW_LIMIT = 5;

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

const getTxns = async (addr: string, limit: number = 10, before?: string) => {
  const params: any[] = [addr, { limit }];
  if (before) {
    params[1].before = before;
  }
  const sigs = await rpc("getSignaturesForAddress", params);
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingMoreTokens, setLoadingMoreTokens] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [allTokens, setAllTokens] = useState<any[]>([]);
  const [displayedTokensCount, setDisplayedTokensCount] = useState(TOKENS_PER_PAGE);
  const [txns, setTxns] = useState<any[]>([]);
  const [hasMoreTxns, setHasMoreTxns] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async (text: string) => {
    await Clipboard.setStringAsync(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert("Copied!", "Address copied to clipboard");
  };

  const loadMoreTransactions = async () => {
    if (loadingMore || !hasMoreTxns || txns.length === 0) return;
    
    setLoadingMore(true);
    try {
      const lastSig = txns[txns.length - 1].sig;
      const newTxns = await getTxns(address, TXNS_PER_PAGE, lastSig);
      
      if (newTxns.length > 0) {
        setTxns([...txns, ...newTxns]);
        setHasMoreTxns(newTxns.length === TXNS_PER_PAGE);
      } else {
        setHasMoreTxns(false);
      }
    } catch (e: any) {
      Alert.alert("Error", "Failed to load more transactions");
    }
    setLoadingMore(false);
  };

  const loadMoreTokens = () => {
    if (loadingMoreTokens) return;
    setLoadingMoreTokens(true);
    setTimeout(() => {
      setDisplayedTokensCount(prev => Math.min(prev + TOKENS_PER_PAGE, allTokens.length));
      setLoadingMoreTokens(false);
    }, 300);
  };

  const search = async (addr?: string) => {
    const searchAddr = (addr || address).trim();
    if (!searchAddr) return Alert.alert("Enter a wallet address");

    setLoading(true);
    try {
      const [bal, tok, tx] = await Promise.all([
        getBalance(searchAddr),
        getTokens(searchAddr),
        getTxns(searchAddr, TXNS_PER_PAGE),
      ]);
      setBalance(bal);
      setAllTokens(tok);
      setDisplayedTokensCount(TOKENS_PER_PAGE);
      setTxns(tx);
      setAddress(searchAddr);
      setHasMoreTxns(tx.length === TXNS_PER_PAGE);
      
      // Add to search history
      if (!searchHistory.includes(searchAddr)) {
        setSearchHistory([searchAddr, ...searchHistory.slice(0, 9)]);
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to fetch wallet data");
    }
    setLoading(false);
  };

  const clearSearch = () => {
    setAddress("");
    setBalance(null);
    setAllTokens([]);
    setDisplayedTokensCount(TOKENS_PER_PAGE);
    setTxns([]);
    setHasMoreTxns(false);
  };

  const displayedTokens = allTokens.slice(0, displayedTokensCount);
  const hasMoreTokens = allTokens.length > displayedTokensCount;

  const displayedHistory = showAllHistory ? searchHistory : searchHistory.slice(0, HISTORY_SHOW_LIMIT);
  const hasMoreHistory = searchHistory.length > HISTORY_SHOW_LIMIT;

  return (
    <SafeAreaView className="flex-1 bg-solana-dark">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header with Gradient Effect */}
        <View className="bg-solana-card border-b border-solana-border px-5 pt-8 pb-6 shadow-lg mt-2">
          <View className="flex-row items-center justify-between mb-5">
            <View className="flex-1">
              <View className="flex-row items-center gap-2 mb-1">
                <View className="w-10 h-10 bg-solana-green/20 rounded-xl items-center justify-center">
                  <Ionicons name="wallet" size={24} color="#14F195" />
                </View>
                <View>
                  <Text className="text-3xl font-bold text-white">SolTrack</Text>
                  <Text className="text-xs text-gray-400">Wallet Explorer</Text>
                </View>
              </View>
            </View>
            {balance !== null && (
              <TouchableOpacity
                onPress={() => search()}
                disabled={loading}
                className="bg-solana-green/20 p-3 rounded-xl border border-solana-green/30"
              >
                <Ionicons name={loading ? "hourglass" : "refresh"} size={22} color="#14F195" />
              </TouchableOpacity>
            )}
          </View>

          {/* Enhanced Search Bar */}
          <View className="flex-row gap-3">
            <View className="flex-1 relative">
              <View className="absolute left-4 top-4 z-10">
                <Ionicons name="search" size={18} color="#666" />
              </View>
              <TextInput
                className="bg-solana-dark text-white p-4 pl-12 pr-12 rounded-2xl text-sm border-2 border-solana-border focus:border-solana-green"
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
                  className="absolute right-3 top-4 bg-solana-dark/50 rounded-full p-1"
                >
                  <Ionicons name="close-circle" size={20} color="#666" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              className="bg-solana-green p-4 rounded-2xl items-center justify-center min-w-[80px] shadow-lg shadow-solana-green/30"
              onPress={() => search()}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#000" size="small" />
              ) : (
                <Ionicons name="arrow-forward" size={22} color="#000" />
              )}
            </TouchableOpacity>
          </View>

          {/* Enhanced Search History with Pagination */}
          {searchHistory.length > 0 && balance === null && (
            <View className="mt-5">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-xs text-gray-400 uppercase tracking-wider font-semibold">
                  Recent Searches ({searchHistory.length})
                </Text>
                {hasMoreHistory && (
                  <TouchableOpacity
                    onPress={() => setShowAllHistory(!showAllHistory)}
                    className="flex-row items-center gap-1"
                  >
                    <Text className="text-xs text-solana-green">
                      {showAllHistory ? "Show Less" : `Show All (${searchHistory.length})`}
                    </Text>
                    <Ionicons
                      name={showAllHistory ? "chevron-up" : "chevron-down"}
                      size={14}
                      color="#14F195"
                    />
                  </TouchableOpacity>
                )}
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="flex-row gap-2"
                contentContainerStyle={{ paddingRight: 20 }}
              >
                {displayedHistory.map((addr, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => search(addr)}
                    className="bg-solana-dark px-4 py-2.5 rounded-xl border border-solana-border active:bg-solana-card"
                  >
                    <View className="flex-row items-center gap-2">
                      <Ionicons name="time-outline" size={14} color="#666" />
                      <Text className="text-white text-xs font-mono">{short(addr, 8)}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View className="px-5 pt-6 pb-8 gap-6">
          {/* Enhanced Stats Cards */}
          {balance !== null && (
            <>
              <View className="flex-row gap-3 mb-2">
                <View className="flex-1 bg-solana-card p-5 rounded-2xl border border-solana-border shadow-lg">
                  <View className="flex-row items-center gap-2 mb-3">
                    <View className="w-8 h-8 bg-solana-green/20 rounded-lg items-center justify-center">
                      <Ionicons name="wallet" size={16} color="#14F195" />
                    </View>
                    <Text className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Balance</Text>
                  </View>
                  <Text className="text-2xl font-bold text-white mb-1">{formatNumber(balance)}</Text>
                  <Text className="text-xs text-gray-500">SOL</Text>
                </View>
                <View className="flex-1 bg-solana-card p-5 rounded-2xl border border-solana-border shadow-lg">
                  <View className="flex-row items-center gap-2 mb-3">
                    <View className="w-8 h-8 bg-solana-green/20 rounded-lg items-center justify-center">
                      <Ionicons name="apps" size={16} color="#14F195" />
                    </View>
                    <Text className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Tokens</Text>
                  </View>
                    <Text className="text-2xl font-bold text-white mb-1">{allTokens.length}</Text>
                  <Text className="text-xs text-gray-500">SPL Tokens</Text>
                </View>
                <View className="flex-1 bg-solana-card p-5 rounded-2xl border border-solana-border shadow-lg">
                  <View className="flex-row items-center gap-2 mb-3">
                    <View className="w-8 h-8 bg-solana-green/20 rounded-lg items-center justify-center">
                      <Ionicons name="swap-horizontal" size={16} color="#14F195" />
                    </View>
                    <Text className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Txns</Text>
                  </View>
                  <Text className="text-2xl font-bold text-white mb-1">{txns.length}</Text>
                  <Text className="text-xs text-gray-500">Recent</Text>
                </View>
              </View>

              {/* Enhanced Address Card */}
              <View className="bg-solana-card p-5 rounded-2xl border border-solana-border shadow-lg">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <View className="flex-row items-center gap-2 mb-2">
                      <Ionicons name="key-outline" size={16} color="#666" />
                      <Text className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Wallet Address</Text>
                    </View>
                    <Text className="text-sm text-white font-mono" numberOfLines={1}>
                      {address}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => copyToClipboard(address)}
                    className="bg-solana-green/20 p-3 rounded-xl ml-3 border border-solana-green/30"
                  >
                    <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={20} color="#14F195" />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`https://solscan.io/account/${address}`)}
                  className="flex-row items-center gap-2 mt-4 pt-4 border-t border-solana-border"
                >
                  <Ionicons name="open-outline" size={16} color="#14F195" />
                  <Text className="text-sm text-solana-green font-semibold">View on Solscan</Text>
                  <Ionicons name="arrow-forward" size={14} color="#14F195" />
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* Enhanced Empty State */}
          {balance === null && !loading && (
            <View className="items-center py-16">
              <View className="w-24 h-24 bg-solana-card rounded-full items-center justify-center mb-6 border border-solana-border">
                <Ionicons name="wallet-outline" size={48} color="#333" />
              </View>
              <Text className="text-white text-xl font-bold mb-2">No Wallet Selected</Text>
              <Text className="text-gray-400 text-sm text-center px-8 leading-5">
                Enter a Solana wallet address above to view balance, tokens, and transaction history
              </Text>
            </View>
          )}

          {/* Enhanced Loading State */}
          {loading && (
            <View className="gap-4">
              <View className="bg-solana-card p-8 rounded-2xl border border-solana-border items-center shadow-lg">
                <ActivityIndicator size="large" color="#14F195" />
                <Text className="text-white text-center mt-4 font-semibold">Loading wallet data...</Text>
                <Text className="text-gray-400 text-xs text-center mt-2">Fetching balance, tokens, and transactions</Text>
              </View>
            </View>
          )}

          {/* Enhanced SPL Tokens Section */}
          {allTokens.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-2">
                  <View className="w-8 h-8 bg-solana-green/20 rounded-lg items-center justify-center">
                    <Ionicons name="diamond" size={18} color="#14F195" />
                  </View>
                  <Text className="text-xl font-bold text-white">SPL Tokens</Text>
                </View>
                <View className="bg-solana-card px-3 py-1 rounded-full border border-solana-border">
                  <Text className="text-xs text-gray-400 font-semibold">{allTokens.length} tokens</Text>
                </View>
              </View>
              <FlatList
                data={displayedTokens}
                keyExtractor={(t) => t.mint}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => copyToClipboard(item.mint)}
                    className="flex-row justify-between items-center bg-solana-card p-4 rounded-xl mb-3 border border-solana-border shadow-md active:opacity-70"
                  >
                    <View className="flex-1">
                      <View className="flex-row items-center gap-3 mb-2">
                        <View className="w-10 h-10 bg-solana-green/20 rounded-full items-center justify-center">
                          <Ionicons name="diamond" size={18} color="#14F195" />
                        </View>
                        <View className="flex-1">
                          <Text className="text-white text-sm font-mono" numberOfLines={1}>
                            {short(item.mint, 12)}
                          </Text>
                          <Text className="text-xs text-gray-400 mt-0.5">
                            {item.decimals} decimals
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View className="items-end ml-3">
                      <Text className="text-solana-green text-base font-bold">
                        {item.amount.toLocaleString(undefined, { maximumFractionDigits: 6 })}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
              
              {/* Load More Tokens Button */}
              {hasMoreTokens && (
                <TouchableOpacity
                  onPress={loadMoreTokens}
                  disabled={loadingMoreTokens}
                  className="bg-solana-card p-4 rounded-xl border border-solana-border items-center mt-2 shadow-md"
                >
                  {loadingMoreTokens ? (
                    <View className="flex-row items-center gap-2">
                      <ActivityIndicator size="small" color="#14F195" />
                      <Text className="text-solana-green text-sm font-semibold">Loading...</Text>
                    </View>
                  ) : (
                    <View className="flex-row items-center gap-2">
                      <Text className="text-solana-green text-sm font-semibold">
                        Load More Tokens ({allTokens.length - displayedTokensCount} remaining)
                      </Text>
                      <Ionicons name="chevron-down" size={16} color="#14F195" />
                    </View>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Enhanced Transactions Section with Pagination */}
          {txns.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center gap-2">
                  <View className="w-8 h-8 bg-solana-green/20 rounded-lg items-center justify-center">
                    <Ionicons name="swap-horizontal" size={18} color="#14F195" />
                  </View>
                  <Text className="text-xl font-bold text-white">Recent Transactions</Text>
                </View>
                <TouchableOpacity
                  onPress={() => Linking.openURL(`https://solscan.io/account/${address}`)}
                  className="flex-row items-center gap-1 bg-solana-card px-3 py-1.5 rounded-full border border-solana-border"
                >
                  <Text className="text-xs text-solana-green font-semibold">View All</Text>
                  <Ionicons name="arrow-forward" size={12} color="#14F195" />
                </TouchableOpacity>
              </View>
              <FlatList
                data={txns}
                keyExtractor={(t, idx) => `${t.sig}-${idx}`}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    className="flex-row justify-between items-center bg-solana-card p-4 rounded-xl mb-3 border border-solana-border shadow-md active:opacity-70"
                    onPress={() => Linking.openURL(`https://solscan.io/tx/${item.sig}`)}
                  >
                    <View className="flex-1 flex-row items-center gap-3">
                      <View className={`w-12 h-12 rounded-full items-center justify-center ${
                        item.ok ? "bg-green-500/20 border border-green-500/30" : "bg-red-500/20 border border-red-500/30"
                      }`}>
                        <Ionicons
                          name={item.ok ? "checkmark-circle" : "close-circle"}
                          size={24}
                          color={item.ok ? "#14F195" : "#ff4444"}
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-white text-sm font-mono mb-1" numberOfLines={1}>
                          {short(item.sig, 14)}
                        </Text>
                        <View className="flex-row items-center gap-2 mt-1">
                          <Ionicons name="time-outline" size={12} color="#666" />
                          <Text className="text-gray-400 text-xs">{timeAgo(item.time)}</Text>
                        </View>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#666" />
                  </TouchableOpacity>
                )}
              />
              
              {/* Load More Button */}
              {hasMoreTxns && (
                <TouchableOpacity
                  onPress={loadMoreTransactions}
                  disabled={loadingMore}
                  className="bg-solana-card p-4 rounded-xl border border-solana-border items-center mt-2 shadow-md"
                >
                  {loadingMore ? (
                    <View className="flex-row items-center gap-2">
                      <ActivityIndicator size="small" color="#14F195" />
                      <Text className="text-solana-green text-sm font-semibold">Loading...</Text>
                    </View>
                  ) : (
                    <View className="flex-row items-center gap-2">
                      <Text className="text-solana-green text-sm font-semibold">Load More Transactions</Text>
                      <Ionicons name="chevron-down" size={16} color="#14F195" />
                    </View>
                  )}
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
