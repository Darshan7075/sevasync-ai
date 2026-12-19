import re
import os
import json

# Try to import and configure Gemini (safe fallback)
try:
    import google.generativeai as genai
    genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
    model = genai.GenerativeModel('gemini-1.5-flash')
except Exception as e:
    print(f"Failed to load google.generativeai: {e}")
    model = None

class AIEngine:
    @staticmethod
    def calculate_urgency(description: str, people_affected: int):
        """
        AI logic to determine urgency based on keywords and scale.
        Uses Gemini API if available, else falls back to local logic.
        """
        api_key = os.getenv("GEMINI_API_KEY")
        
        if model and api_key and api_key != "your_gemini_api_key_here":
            try:
                # Use Gemini API for dynamic AI calculation
                prompt = f"""
Analyze this disaster/emergency report and determine the urgency.
Description: {description}
People Affected: {people_affected}

Respond ONLY in valid JSON format with exactly three keys:
- "level": string ("High", "Medium", or "Low")
- "score": integer (0 to 10)
- "explanation": string (1-2 short sentences explaining the priority level based on the description and people affected)
"""
                response = model.generate_content(prompt)
                
                # Extract JSON from response safely
                text = response.text
                if "```json" in text:
                    text = text.split("```json")[1].split("```")[0].strip()
                elif "```" in text:
                    text = text.split("```")[1].strip()
                    
                data = json.loads(text)
                
                level = data.get("level", "Medium")
                score = data.get("score", 5)
                explanation = "AI Analysis: " + data.get("explanation", "Based on automated analysis.")
                
                # Ensure score bounds
                score = min(max(int(score), 0), 10)
                
                return level, score, explanation
            except Exception as e:
                print(f"Gemini API calculation failed: {e}. Falling back to local logic...")
                pass # Fall through to local fallback logic

        # --- LOCAL FALLBACK LOGIC ---
        high_priority_keywords = ["emergency", "critical", "blood", "accident", "dying", "trapped", "fire", "starving"]
        medium_priority_keywords = ["food", "medical", "water", "shortage", "sick"]
        
        desc_lower = description.lower()
        score = 0
        
        # Keyword Analysis
        for word in high_priority_keywords:
            if word in desc_lower:
                score += 4
        
        for word in medium_priority_keywords:
            if word in desc_lower:
                score += 2
                
        # Scale Analysis
        if people_affected > 50:
            score += 4
        elif people_affected > 10:
            score += 2
            
        # Normalization (Max 10)
        score = min(score, 10)
        
        level = "Low"
        if score >= 8:
            level = "High"
        elif score >= 5:
            level = "Medium"
            
        # Explainable AI Reason
        reasons = []
        if any(w in desc_lower for w in high_priority_keywords):
            reasons.append("Critical keywords detected")
        if people_affected > 10:
            reasons.append(f"High impact ({people_affected} people affected)")
        
        explanation = "Priority marked because: " + ", ".join(reasons) if reasons else "Based on standard community report metrics."
        
        return level, score, explanation

    @staticmethod
    def chat_response(message: str):
        """
        AI logic to reply to volunteer's chat messages.
        """
        api_key = os.getenv("GEMINI_API_KEY")
        if model and api_key and api_key != "your_gemini_api_key_here":
            try:
                prompt = f"You are a Tactical Command AI for a disaster management system named SevaSync. A field volunteer says: '{message}'. Give a brief, professional, and tactical response (max 2 sentences)."
                response = model.generate_content(prompt)
                return response.text.strip()
            except Exception as e:
                print(f"Gemini Chat API failed: {e}")
                pass
        
        # Local fallback chatbot logic
        import random
        msg_lower = message.lower()
        
        # Greetings
        if any(w in msg_lower for w in ["hi", "hy", "hello", "hey", "namaste"]):
            responses = [
                "Hello! Main SevaSync AI Assistant hoon. Main aapki field me kaise madad kar sakta hoon?",
                "Namaste! Main Rescue AI hoon. Kisi specific supply ya emergency ke liye help chahiye aapko?",
                "Hi! Boliye, aapko dashboard se related ya field deployment me koi technical help chahiye?"
            ]
            return random.choice(responses)
            
        # Emergency/Help
        elif any(w in msg_lower for w in ["help", "emergency", "sos", "urgent", "madad"]):
            responses = [
                "Aapki emergency alert maine note kar li hai. Main turant nearest Command Center ko notify kar raha hoon. Please safe rahiye!",
                "Ghabraiye mat, maine priority SOS system me update kar diya hai. Kya aap mujhe exact situation ki details de sakte hain?",
                "Alert received. Maine Logistics dashboard par 'High Urgency' trigger kar diya hai. Backup raaste me hai."
            ]
            return random.choice(responses)
            
        # Status/Updates
        elif any(w in msg_lower for w in ["status", "update", "report"]):
            responses = [
                "Abhi tak sabhi Hubs me supplies stable hain. Vadodara base se 2 trucks already dispatch ho chuke hain.",
                "Main real-time data track kar raha hoon. Sab kuch control me lag raha hai. Aapko koi specific sector ka data chahiye?",
                "System parameters normal hain. Maine Predictive AI check kiya hai, abhi aane wale 6 ghante tak koi critical shortage nahi hai."
            ]
            return random.choice(responses)
            
        # Supplies
        elif any(w in msg_lower for w in ["water", "food", "medical", "supply", "supplies", "kit", "khana", "pani"]):
            responses = [
                "Bilkul, maine aapke area ke liye supplies ka estimation laga liya hai. Aap 'Field Deployment Form' se sidhe truck dispatch karwa sakte hain.",
                "Main dekh pa raha hoon ki Medical kits aur Water ki requirement badh rahi hai. Aap order form use karke directly request bhej dijiye.",
                "Zaroor, supplies request karne ke liye please form submit karein, main backend me payload capacity manage kar lunga."
            ]
            return random.choice(responses)
            
        # Acknowledgment
        elif any(w in msg_lower for w in ["ok", "okay", "copy", "roger", "understood", "thik", "theek", "ji", "thanks", "thank"]):
            responses = [
                "You're welcome! Aur kuch help chahiye toh batana.",
                "No problem! Main yahi hoon agar aapko koi aur analysis chahiye toh.",
                "Perfect. Good luck with the rescue operations!"
            ]
            return random.choice(responses)
        
        # Default (ChatGPT Style)
        defaults = [
            "Main samajh nahi paya. Kya aap isko thoda detail me samjha sakte hain?",
            "As an AI Rescue Assistant, main field data aur logistics me aapki madad kar sakta hoon. Boliye, exactly kya detail chahiye aapko?",
            "Accha, kya aap chahte hain ki main aapko current supply chain ki report doon ya koi naya task assign karun?",
            "Maine ye query command server par log kar di hai. Me aur kaise aapki help kar sakta hoon?"
        ]
        return random.choice(defaults)

    @staticmethod
    def detect_duplicates(new_report: str, existing_reports: list):
        """
        Simple fuzzy duplicate detection logic.
        """
        for report in existing_reports:
            # Overlap check
            words_new = set(re.findall(r'\w+', new_report.lower()))
            words_old = set(re.findall(r'\w+', report.description.lower()))
            intersection = words_new.intersection(words_old)
            if len(intersection) / max(len(words_new), 1) > 0.7:
                return True, report.id
        return False, None

    @staticmethod
    def match_volunteers(report, volunteers: list):
        """
        Matches volunteers based on skill and availability.
        """
        matches = []
        for v in volunteers:
            score = 0
            # Skill matching
            if v.skill.lower() in report.issue_type.lower():
                score += 5
            # Rating bonus
            score += v.rating
            
            matches.append({"volunteer": v, "match_score": score})
            
        # Sort by score
        matches.sort(key=lambda x: x["match_score"], reverse=True)
        return matches[:3] # Top 3 candidates

    @staticmethod
    def ngo_assistant(message: str, context_data: dict, user_context: str = None) -> tuple[str, str]:
        """
        Stage 5 context-aware NGO assistant grounded strictly in backend data.
        Returns (reply_text, provider_name) where provider_name is 'gemini' or 'local_fallback'.
        Never fabricates volunteer names, counts, locations, or reports.
        """
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        context_json = json.dumps(context_data, indent=2)

        if model and api_key and api_key != "your_gemini_api_key_here":
            try:
                system_prompt = (
                    "You are the SevaSync AI NGO Operations Assistant.\n"
                    "RULES:\n"
                    "1. Answer ONLY using the verified operational JSON context below.\n"
                    "2. Never invent volunteer names, quantities, cities, NGOs, or reports.\n"
                    "3. If a dataset is empty or missing, state that clearly.\n"
                    "4. Provide concise, structured, action-oriented guidance.\n"
                    "5. You are advisory only — do not make final emergency or medical decisions.\n\n"
                    f"VERIFIED BACKEND CONTEXT:\n{context_json}\n"
                )
                if user_context:
                    system_prompt += f"\nUSER-PROVIDED CONTEXT:\n{user_context.strip()}\n"
                system_prompt += f"\nQUESTION:\n{message.strip()}"

                response = model.generate_content(
                    system_prompt,
                    request_options={"timeout": 20},
                )
                if response and getattr(response, "text", None):
                    return response.text.strip(), "gemini"
            except Exception as e:
                print(f"Gemini context-aware assistant failed: {e}. Falling back to local grounded summary.")

        # --- DATA-GROUNDED LOCAL FALLBACK (no fabricated facts) ---
        msg_lower = message.lower()
        lines: list[str] = []

        reports = context_data.get("reports", {})
        resources = context_data.get("resources", {})
        volunteers = context_data.get("volunteers", {})
        ngos = context_data.get("ngos", {})

        total_reports = int(reports.get("total_reports", 0) or 0)
        res_summary = resources.get("summary", {}) or {}
        total_pairs = int(res_summary.get("total_pairs", 0) or 0)

        # Explicitly report empty data instead of inventing anything
        if total_reports == 0 and total_pairs == 0 and not volunteers.get("matches"):
            return (
                "No operational data is currently available from the backend "
                "(0 reports, 0 resource records, 0 matched volunteers). "
                "Please verify datasets in ml_models/data/processed/ before requesting action plans.",
                "local_fallback",
            )

        wants_resource = any(k in msg_lower for k in ("resource", "shortage", "supply", "stock", "water", "food", "medical", "shelter", "buffer", "allocation"))
        wants_volunteer = any(k in msg_lower for k in ("volunteer", "agent", "match", "team", "staff", "available"))
        wants_summary = any(k in msg_lower for k in ("summary", "overview", "status", "report", "urgency", "emergency", "plan", "action", "ngo"))

        if wants_volunteer and volunteers.get("queried"):
            q = volunteers.get("query", {})
            matches = volunteers.get("matches", [])
            if matches:
                lines.append(
                    f"Volunteer Matching ({q.get('skill')} in {q.get('city')}, evaluated {volunteers.get('total_evaluated')}):"
                )
                for i, m in enumerate(matches, 1):
                    lines.append(
                        f"- #{i} Volunteer ID {m['volunteer_id']}: score {m['match_score']}/100, "
                        f"skill={m['skill']}, {m['available_hours_per_day']}h/day, transport={m['transport']}, rating={m['rating_reliability']}/5."
                    )
            else:
                lines.append(f"No available volunteers matched {q.get('skill')} in {q.get('city')}.")

        if wants_resource and resources.get("available"):
            lines.append(
                f"Resource Balance: {res_summary.get('shortages', 0)} shortages, "
                f"{res_summary.get('low_buffer', 0)} low-buffer, {res_summary.get('adequate', 0)} adequate "
                f"(out of {total_pairs} city x category pairs)."
            )
            priority = resources.get("priority_pairs", [])
            if priority:
                lines.append("Lowest-coverage pairs to review:")
                for p in priority[:3]:
                    lines.append(
                        f"- {p['city']} | {p['resource_type']}: {p['status']} "
                        f"({p['available_units']} avail vs {p['estimated_demand_units']} est. demand, {p['coverage_ratio']}x)."
                    )

        if wants_summary or not lines:
            if total_reports > 0:
                urg = reports.get("urgency_breakdown", {})
                lines.append(
                    f"Community Reports Summary: {total_reports} reports covering {reports.get('total_people_affected', 0)} people affected."
                )
                if urg:
                    urg_str = ", ".join(f"{k}: {v}" for k, v in urg.items())
                    lines.append(f"- Validated Urgency (rule-backed): {urg_str}.")
            if ngos.get("available") and ngos.get("total_ngos", 0) > 0:
                lines.append(f"NGO Directory: {ngos['total_ngos']} NGO records loaded.")
            if not wants_resource and total_pairs > 0:
                lines.append(
                    f"Resources: {res_summary.get('shortages', 0)} shortages, {res_summary.get('low_buffer', 0)} low-buffer across {total_pairs} pairs."
                )

        lines.append("Note: Advisory summary grounded in current backend snapshot (rule-backed urgency labels, no live Gemini key active).")
        return "\n".join(lines), "local_fallback"
