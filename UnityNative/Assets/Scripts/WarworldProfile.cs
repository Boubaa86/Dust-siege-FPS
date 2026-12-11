using System.Collections.Generic;
using UnityEngine;

public static class WarworldProfile
{
    const string CreditsKey = "ww_native_credits";
    const string XpKey = "ww_native_xp";
    const string KillsKey = "ww_native_kills";
    const string BestWaveKey = "ww_native_best_wave";
    const string SkinsKey = "ww_native_skins";
    const string EquippedSkinKey = "ww_native_skin_equipped";

    public static int Credits { get; private set; }
    public static int XP { get; private set; }
    public static int Kills { get; private set; }
    public static int BestWave { get; private set; }
    public static int Level => 1 + XP / 250;
    public static int EquippedSkin { get; private set; }

    static HashSet<int> ownedSkins = new HashSet<int>();

    public static void Load()
    {
        Credits = PlayerPrefs.GetInt(CreditsKey, 500);
        XP = PlayerPrefs.GetInt(XpKey, 0);
        Kills = PlayerPrefs.GetInt(KillsKey, 0);
        BestWave = PlayerPrefs.GetInt(BestWaveKey, 0);
        EquippedSkin = PlayerPrefs.GetInt(EquippedSkinKey, 0);
        ownedSkins.Clear();
        ownedSkins.Add(0);
        string raw = PlayerPrefs.GetString(SkinsKey, "0");
        foreach (string part in raw.Split(','))
            if (int.TryParse(part, out int id)) ownedSkins.Add(id);
        if (!ownedSkins.Contains(EquippedSkin)) EquippedSkin = 0;
    }

    public static bool OwnsSkin(int id) => ownedSkins.Contains(id);

    public static bool BuySkin(int id, int price)
    {
        if (ownedSkins.Contains(id)) return true;
        if (price < 0 || Credits < price) return false;
        Credits -= price;
        ownedSkins.Add(id);
        Save();
        return true;
    }

    public static void EquipSkin(int id)
    {
        if (!ownedSkins.Contains(id)) return;
        EquippedSkin = id;
        Save();
    }

    public static void AddCredits(int amount)
    {
        Credits = Mathf.Max(0, Credits + amount);
        Save();
    }

    public static bool SpendCredits(int amount)
    {
        if (amount < 0 || Credits < amount) return false;
        Credits -= amount;
        Save();
        return true;
    }

    public static void AddXP(int amount)
    {
        XP = Mathf.Max(0, XP + amount);
        Save();
    }

    public static void AddKill()
    {
        Kills++;
        Save();
    }

    public static void MergeCloud(int bank, int xp, int kills, int bestWave)
    {
        if (bank >= 0) Credits = bank;
        XP = Mathf.Max(XP,xp);
        Kills = Mathf.Max(Kills,kills);
        BestWave = Mathf.Max(BestWave,bestWave);
        Save();
    }

    public static void SetBestWave(int wave)
    {
        if (wave > BestWave) { BestWave = wave; Save(); }
    }

    public static void Save()
    {
        PlayerPrefs.SetInt(CreditsKey, Credits);
        PlayerPrefs.SetInt(XpKey, XP);
        PlayerPrefs.SetInt(KillsKey, Kills);
        PlayerPrefs.SetInt(BestWaveKey, BestWave);
        PlayerPrefs.SetInt(EquippedSkinKey, EquippedSkin);
        PlayerPrefs.SetString(SkinsKey, string.Join(",", ownedSkins));
        PlayerPrefs.Save();
    }
}
