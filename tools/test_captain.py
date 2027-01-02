import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from server import captain


class CaptainDialogueTest(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.object(captain, "DATABASE", Path(directory) / "chat.sqlite"))

    def ask(self, message, intent, reaction="", recent=(), grammatical=True, rewrite=""):
        assessment = {
            "english": True, "grammatical": grammatical, "intent": intent,
            "topic": "World Cup", "rewrite": rewrite, "reaction": reaction,
        }
        with patch.object(captain, "ask_model", return_value=assessment) as model:
            result = captain.reply("test-session", message, recent)
            if model.called:
                context = json.loads(model.call_args.args[1])
                self.assertEqual(context["latest_message"], message)
                self.assertEqual(context["recent_turns"], list(recent))
        return result

    def test_comments_and_generic_requests_do_not_advance(self):
        before = self.ask("Your gills startled me.", "duty", "My gills caught you off guard, did they?")
        self.assertIn("My gills", before["reply"])
        self.assertEqual(before["cue"], captain.CUES[0])
        generic = self.ask("Tell me more.", "duty")
        self.assertEqual(generic["cue"], before["cue"])
        leak = self.ask("That chest looks important.", "duty", captain.STORY[0])
        self.assertNotIn("treasure", leak["reply"])
        self.assertEqual(leak["cue"], before["cue"])

    def test_direct_questions_unlock_one_fact_and_repeat_known_facts(self):
        future = self.ask("What would you pay me?", "reward")
        self.assertNotIn("one third", future["reply"])
        duty = self.ask("Did you have to look after the chest?", "duty", "You noticed the chest, then.")
        self.assertIn(captain.STORY[0], duty["reply"])
        self.assertEqual(duty["cue"], captain.CUES[1])
        repeated = self.ask("What were you guarding?", "duty")
        self.assertEqual(repeated["cue"], duty["cue"])
        self.assertIn(captain.STORY[0], repeated["reply"])
        self.assertNotIn("knocked", repeated["reply"])
        follow_up = self.ask("And then?", "conversation",
                             recent=[{"role": "captain", "text": repeated["reply"]}])
        self.assertIn(captain.STORY[1], follow_up["reply"])
        self.assertEqual(follow_up["cue"], captain.CUES[2])

    def test_decline_detour_and_grammar_keep_the_story_in_place(self):
        decline = self.ask("No thanks, I don't want to hear it.", "duty")
        self.assertEqual(decline["reply"], "Very well. We can leave it there.")
        outside = self.ask("Who won the World Cup?", "outside")
        self.assertIn("World Cup", outside["reply"])
        follow_up = self.ask("And then?", "duty",
                             recent=[{"role": "captain", "text": outside["reply"]}])
        self.assertEqual(follow_up["cue"], captain.CUES[0])
        grammar = self.ask("What you did guard?", "duty")
        self.assertIn("What did you guard?", grammar["reply"])
        self.assertEqual(grammar["cue"], captain.CUES[0])


    def test_nymph_uses_her_own_voice_and_has_no_captain_progress(self):
        assessment = {"english": True, "correction": "", "outside": "",
                      "reply": "The Ancient Arch is my home."}
        with patch.object(captain, "ask_model", return_value=assessment) as model:
            line = captain.nymph_reply("Who are you?", [])
        self.assertIn("Ancient Arch", line["reply"])
        self.assertIn("sea nymph", model.call_args.args[0])
        self.assertFalse(line["finished"])
        self.assertFalse(captain.DATABASE.exists())
        outside = captain.nymph_reply("What is the weather in New York right now?", [])
        self.assertIn("this arch", outside["reply"])
        self.assertIn("weather in New York", outside["reply"])


if __name__ == "__main__":
    unittest.main()
