"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther } from "viem";
import { ConnectButton } from "./ConnectButton";
const ADDR=(process.env.NEXT_PUBLIC_CONTRACT_ADDRESS||"0x0") as `0x${string}`;
const ABI=[
  {name:"create",type:"function",stateMutability:"nonpayable",inputs:[{name:"name",type:"string"},{name:"mission",type:"string"},{name:"category",type:"string"}],outputs:[]},
  {name:"donate",type:"function",stateMutability:"payable",inputs:[{name:"id",type:"uint256"},{name:"message",type:"string"}],outputs:[]},
  {name:"getRecentDonations",type:"function",stateMutability:"view",inputs:[{name:"count",type:"uint256"}],outputs:[{type:"tuple[]",components:[{name:"donor",type:"address"},{name:"campaignId",type:"uint256"},{name:"amount",type:"uint256"},{name:"message",type:"string"},{name:"timestamp",type:"uint256"}]}]},
  {name:"getCampaign",type:"function",stateMutability:"view",inputs:[{name:"id",type:"uint256"}],outputs:[{type:"tuple",components:[{name:"beneficiary",type:"address"},{name:"name",type:"string"},{name:"mission",type:"string"},{name:"category",type:"string"},{name:"raised",type:"uint256"},{name:"donorCount",type:"uint256"},{name:"active",type:"bool"},{name:"createdAt",type:"uint256"}]}]},
  {name:"totalCampaigns",type:"function",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
] as const;
const fmt=(a:string)=>`${a.slice(0,6)}...${a.slice(-4)}`;
const timeAgo=(ts:bigint)=>{const d=Date.now()/1000-Number(ts);if(d<60)return`${Math.floor(d)}s ago`;if(d<3600)return`${Math.floor(d/60)}m ago`;if(d<86400)return`${Math.floor(d/3600)}h ago`;return`${Math.floor(d/86400)}d ago`;};
export default function App(){
  const {address,isConnected}=useAccount();
  const [tab,setTab]=useState<"browse"|"create">("browse");
  const [viewId,setViewId]=useState("0");
  const [donAmt,setDonAmt]=useState("1");
  const [donMsg,setDonMsg]=useState("");
  const [form,setForm]=useState({name:"",mission:"",category:"Education"});
  const {data:total,refetch:rTotal}=useReadContract({address:ADDR,abi:ABI,functionName:"totalCampaigns"});
  const {data:campaign,refetch:rCampaign}=useReadContract({address:ADDR,abi:ABI,functionName:"getCampaign",args:[BigInt(viewId||"0")]});
  const {data:recents,refetch:rRecents}=useReadContract({address:ADDR,abi:ABI,functionName:"getRecentDonations",args:[BigInt(10)]});
  const {writeContract,data:txHash,isPending,reset}=useWriteContract();
  const {isSuccess,isLoading:isConfirming}=useWaitForTransactionReceipt({hash:txHash,query:{enabled:!!txHash}});
  useEffect(()=>{if(!isSuccess)return;rTotal();rCampaign();rRecents();reset();setForm({name:"",mission:"",category:"Education"});setTab("browse");},[isSuccess]);// eslint-disable-line
  const busy=isPending||isConfirming;
  const CATS=["Education","Health","Environment","Animals","Community","Disaster Relief"];
  return(
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="text-2xl">❤️</span><span className="font-bold text-lg">Arc Charity</span><span className="text-xs bg-rose-500/20 text-rose-400 border border-rose-500/30 px-2 py-0.5 rounded-full">{total?.toString()??"0"} causes</span></div>
        <ConnectButton/>
      </header>
      <main className="flex-1 max-w-xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="text-center"><h1 className="text-4xl font-extrabold bg-gradient-to-br from-rose-400 to-pink-500 bg-clip-text text-transparent">Give with USDC ❤️</h1><p className="text-gray-400 text-sm mt-1">Support causes you care about on Arc</p></div>
        {busy&&<div className="text-center text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl py-3 animate-pulse">{isPending?"Confirm in wallet...":"Processing..."}</div>}
        <div className="flex gap-2">{(["browse","create"] as const).map(t=><button key={t} onClick={()=>setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${tab===t?"bg-rose-500 text-white":"bg-gray-800 text-gray-400 hover:bg-gray-700"}`}>{t==="create"?"Start a Cause":"Browse"}</button>)}</div>
        {tab==="create"&&<div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Cause Name</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Help rebuild after flood..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-rose-500"/></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Mission</label><textarea value={form.mission} onChange={e=>setForm(f=>({...f,mission:e.target.value}))} rows={3} placeholder="Our mission is to..." className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-rose-500 resize-none"/></div>
          <div className="space-y-1"><label className="text-xs text-gray-500 uppercase tracking-wider">Category</label><div className="flex flex-wrap gap-2">{CATS.map(c=><button key={c} onClick={()=>setForm(f=>({...f,category:c}))} className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${form.category===c?"bg-rose-500 border-rose-500 text-white":"bg-gray-800 border-gray-700 text-gray-400"}`}>{c}</button>)}</div></div>
          <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"create",args:[form.name,form.mission,form.category]})} disabled={!isConnected||busy||!form.name||!form.mission} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white hover:opacity-90 disabled:opacity-40">{busy?"Creating...":"Create Cause ❤️"}</button>
        </div>}
        {tab==="browse"&&<div className="space-y-4">
          <input value={viewId} onChange={e=>setViewId(e.target.value)} placeholder="Cause ID" type="number" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-rose-500"/>
          {campaign&&<div className="bg-gray-900 border border-rose-500/20 rounded-2xl p-6 space-y-4 shadow-[0_0_30px_rgba(244,63,94,0.05)]">
            <div><div className="flex items-center gap-2 mb-1"><span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full">{campaign.category}</span></div><h3 className="font-bold text-xl">{campaign.name}</h3><p className="text-xs text-gray-500 mt-1">by {fmt(campaign.beneficiary)}</p></div>
            <p className="text-sm text-gray-400">{campaign.mission}</p>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3"><div className="text-rose-400 text-2xl font-black">{formatEther(campaign.raised)}</div><div className="text-xs text-gray-500">USDC raised</div></div>
              <div className="bg-gray-800 rounded-xl p-3"><div className="text-white text-2xl font-black">{campaign.donorCount.toString()}</div><div className="text-xs text-gray-500">donors</div></div>
            </div>
            <div className="flex gap-2">{["0.5","1","5","10"].map(v=><button key={v} onClick={()=>setDonAmt(v)} className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${donAmt===v?"bg-rose-500 border-rose-500 text-white":"bg-gray-800 border-gray-700 text-gray-400"}`}>{v}</button>)}</div>
            <input value={donMsg} onChange={e=>setDonMsg(e.target.value)} placeholder="Leave a message... (optional)" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-rose-500"/>
            <button onClick={()=>writeContract({address:ADDR,abi:ABI,functionName:"donate",args:[BigInt(viewId),donMsg],value:parseEther(donAmt||"0")})} disabled={!isConnected||busy} className="w-full py-3 bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-40">{!isConnected?"Connect Wallet":busy?"...":"❤️ Donate "+donAmt+" USDC"}</button>
          </div>}
          {recents&&recents.length>0&&<div className="space-y-2"><h2 className="text-xs text-gray-500 uppercase tracking-widest">Recent Donations</h2>
            {recents.slice().reverse().map((d,i)=><div key={i} className="flex items-start gap-3 bg-gray-900 border border-gray-800 rounded-xl px-4 py-3"><span>❤️</span><div className="flex-1 min-w-0"><div className="text-xs text-gray-500"><span className="text-gray-300 font-mono">{fmt(d.donor)}</span> → Cause #{d.campaignId.toString()}</div>{d.message&&<div className="text-sm text-gray-300 truncate">"{d.message}"</div>}</div><div className="text-right shrink-0"><div className="font-bold text-rose-400">{formatEther(d.amount)} USDC</div><div className="text-xs text-gray-600">{timeAgo(d.timestamp)}</div></div></div>)}
          </div>}
        </div>}
      </main>
      <footer className="border-t border-gray-800 py-4 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-rose-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}
