"""LangGraph workflow for Mission Analysis and Team Assignment."""
from typing import Dict, Any, Literal, List
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage
from langchain_openai import ChatOpenAI
import json

# Initialize LLM
llm = ChatOpenAI(model="gpt-4", temperature=0.7)

async def analyze_mission(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze the mission and extract key information.
    
    Args:
        state: Contains mission_data with title, description, requirements, tech_stack
    
    Returns:
        Updated state with mission_analysis
    """
    mission_data = state.get("mission_data", {})
    
    analysis_prompt = f"""
    Analyze this mission and provide structured insights:
    
    Mission Title: {mission_data.get('title')}
    Description: {mission_data.get('description')}
    Requirements: {json.dumps(mission_data.get('requirements', []))}
    Tech Stack: {mission_data.get('tech_stack', [])}
    Business Goal: {mission_data.get('business_goal', '')}
    
    Provide:
    1. Key deliverables (tasks)
    2. Required skills and expertise
    3. Estimated timeline
    4. Risk assessment
    5. Team composition recommendation
    
    Format as JSON with keys: deliverables, required_skills, timeline_estimate_hours, risks, team_recommendation
    """
    
    response = await llm.ainvoke([HumanMessage(content=analysis_prompt)])
    
    try:
        analysis_result = json.loads(response.content)
    except json.JSONDecodeError:
        # Extract JSON from response if wrapped in markdown
        content = response.content
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        analysis_result = json.loads(content)
    
    state["mission_analysis"] = analysis_result
    return state


async def fetch_employee_data(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Fetch employees with their roles, expertise, and availability.
    
    In a real scenario, this would query the database.
    For now, we'll format the provided employee data.
    """
    employees = state.get("employees", [])
    
    # Format employee data for assignment
    employee_profiles = []
    for emp in employees:
        profile = {
            "id": emp.get("_id") or emp.get("id"),
            "name": emp.get("full_name") or emp.get("name"),
            "email": emp.get("email"),
            "role": emp.get("role", ""),
            "expertise": emp.get("expertise", []),
            "skills": emp.get("skills_matrix", emp.get("skills", [])),
            "current_load": emp.get("current_load", 0),  # Number of active tasks
            "availability": emp.get("availability", 1.0),  # 0.0 to 1.0
            "specialties": emp.get("specialties", [])
        }
        employee_profiles.append(profile)
    
    state["employee_profiles"] = employee_profiles
    return state


async def assign_team_members(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Use AI to assign team members based on skills and availability.
    """
    mission_analysis = state.get("mission_analysis", {})
    employee_profiles = state.get("employee_profiles", [])
    
    assignment_prompt = f"""
    Assign team members for this mission based on skills match and availability.
    
    Mission Requirements:
    - Required Skills: {mission_analysis.get('required_skills', [])}
    - Team Recommendation: {mission_analysis.get('team_recommendation', '')}
    
    Available Team Members:
    {json.dumps(employee_profiles, indent=2)}
    
    Provide a JSON response with:
    1. team_lead (assign the most senior/capable person)
    2. team_members (array with assigned members and their roles)
    3. skill_gaps (if any)
    4. recommendations (for team dynamics)
    
    Format: {{"team_lead": {{}}, "team_members": [], "skill_gaps": [], "recommendations": ""}}
    """
    
    response = await llm.ainvoke([HumanMessage(content=assignment_prompt)])
    
    try:
        assignment = json.loads(response.content)
    except json.JSONDecodeError:
        content = response.content
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        assignment = json.loads(content)
    
    state["team_assignment"] = assignment
    return state


async def generate_tasks(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generate detailed task list with subtasks, estimates, and dependencies.
    """
    mission_data = state.get("mission_data", {})
    mission_analysis = state.get("mission_analysis", {})
    team_assignment = state.get("team_assignment", {})
    
    task_generation_prompt = f"""
    Create a detailed task breakdown for this mission.
    
    Mission: {mission_data.get('title')}
    Analysis: {json.dumps(mission_analysis)}
    Team: {json.dumps(team_assignment.get('team_members', []))}
    
    Generate tasks with:
    1. Task title and description
    2. Subtasks (if applicable)
    3. Estimated hours
    4. Assigned team member
    5. Dependencies
    6. Priority (P0-P3)
    7. Acceptance criteria
    
    Return as JSON array of tasks.
    """
    
    response = await llm.ainvoke([HumanMessage(content=task_generation_prompt)])
    
    try:
        tasks = json.loads(response.content)
    except json.JSONDecodeError:
        content = response.content
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0]
        tasks = json.loads(content)
    
    # Ensure tasks is a list
    if not isinstance(tasks, list):
        tasks = tasks.get("tasks", [])
    
    state["generated_tasks"] = tasks
    return state


async def create_mission_proposal(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Create the final proposal combining all analysis and assignments.
    """
    proposal = {
        "mission_id": state.get("mission_id"),
        "mission_analysis": state.get("mission_analysis", {}),
        "team_assignment": state.get("team_assignment", {}),
        "generated_tasks": state.get("generated_tasks", []),
        "status": "review",
        "timestamp": state.get("timestamp")
    }
    
    state["proposal"] = proposal
    return state


def create_mission_analysis_graph():
    """Create the mission analysis LangGraph workflow."""
    workflow = StateGraph(dict)
    
    # Add nodes
    workflow.add_node("analyze_mission", analyze_mission)
    workflow.add_node("fetch_employees", fetch_employee_data)
    workflow.add_node("assign_team", assign_team_members)
    workflow.add_node("generate_tasks", generate_tasks)
    workflow.add_node("create_proposal", create_mission_proposal)
    
    # Set entry point
    workflow.set_entry_point("analyze_mission")
    
    # Add edges
    workflow.add_edge("analyze_mission", "fetch_employees")
    workflow.add_edge("fetch_employees", "assign_team")
    workflow.add_edge("assign_team", "generate_tasks")
    workflow.add_edge("generate_tasks", "create_proposal")
    workflow.add_edge("create_proposal", END)
    
    return workflow.compile()


# Global graph instance
mission_analysis_graph = create_mission_analysis_graph()
